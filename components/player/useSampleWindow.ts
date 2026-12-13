import { useEffect, useMemo, useRef, useState } from "react";

import type { Dispatch, SetStateAction } from "react";
import type { TapeChunk } from "@/lib/tape/handleTapeMessage";
import type { SampleRange } from "@/lib/waveform/visibleSampleRange";

import fetchScrubChunk from "./tape/fetchScrubChunk";

// The scrub audio's samples behind the view, one array per waveform lane
// (left and right, or their mix for one lane), from sample `start`;
// endsFile when they run to the file's last sample.
type SampleWindow = Readonly<{
  start: number;
  lanes: readonly Float32Array[];
  endsFile: boolean;
}>;

// The chunks fetched so far, kept with their file so another file's samples
// are never drawn, and in state so a view they already cover is drawn from
// them in the same render, never a frame later.
// chunkCount is how many chunks the file has, once a reply has said so.
type ChunkStore = Readonly<{
  mediaId: string;
  chunks: ReadonlyMap<number, TapeChunk>;
  chunkCount: number | null;
}>;

// The tape's 2 s chunks; enough are kept to scroll back and forth.
const chunkSamples = 96_000;
const keptChunks = 24;

const toLanes = (left: Float32Array, right: Float32Array, count: number) => {
  if (count > 1) return [left, right];
  const mix = left.map((value, index) => (value + (right[index] ?? 0)) / 2);
  return [mix];
};

const joinChunks = (chunks: readonly TapeChunk[], laneCount: number) => {
  const length = chunks.reduce((sum, chunk) => sum + chunk.left.length, 0);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    left.set(chunk.left, offset);
    right.set(chunk.right, offset);
    offset += chunk.left.length;
  }
  const start = chunks[0]?.start ?? 0;
  return { start, lanes: toLanes(left, right, laneCount) };
};

type FetchedChunk = Readonly<{
  index: number;
  chunk: TapeChunk;
  totalSamples: number;
}> | null;

const fetchChunk = async (
  mediaId: string,
  index: number,
): Promise<FetchedChunk> => {
  const start = index * chunkSamples;
  const range = { index, start, end: start + chunkSamples };
  const fetched = await fetchScrubChunk(mediaId, range);
  return fetched && { index, ...fetched };
};

// Adds the new chunks and drops the farthest from the view once there are
// too many.
const addChunks = (
  store: ChunkStore,
  fetched: readonly FetchedChunk[],
  first: number,
): ChunkStore => {
  const chunks = new Map(store.chunks);
  fetched.forEach((item) => item && chunks.set(item.index, item.chunk));
  const total = fetched.find((item) => item !== null)?.totalSamples;
  const chunkCount = total === undefined
    ? store.chunkCount
    : Math.ceil(total / chunkSamples);
  const byDistance = [...chunks.keys()].sort((one, other) => {
    return Math.abs(other - first) - Math.abs(one - first);
  });
  const extra = byDistance.slice(0, chunks.size - keptChunks);
  extra.forEach((index) => chunks.delete(index));
  return { mediaId: store.mediaId, chunks, chunkCount };
};

const listIndexes = (first: number, last: number) => {
  const from = Math.max(first, 0);
  const count = Math.max(last - from + 1, 0);
  return Array.from({ length: count }, (_, offset) => from + offset);
};

// The view's chunks joined, stopping at the file's last chunk: the view
// can reach a frame past the end, where there's no chunk to wait for.
const joinView = (
  store: ChunkStore,
  span: Readonly<{ first: number; last: number }>,
  laneCount: number,
) => {
  const count = store.chunkCount ?? Number.POSITIVE_INFINITY;
  const last = Math.min(span.last, count - 1);
  const indexes = listIndexes(span.first, last);
  const chunks = indexes.map((index) => store.chunks.get(index));
  const loaded = chunks.filter((chunk) => chunk !== undefined);
  if (indexes.length === 0 || loaded.length < indexes.length) return null;
  return { ...joinChunks(loaded, laneCount), endsFile: last === count - 1 };
};

type ChunkFetching = Readonly<{
  mediaId: string;
  first: number;
  last: number;
  store: ChunkStore;
  setStore: Dispatch<SetStateAction<ChunkStore>>;
}>;

// The chunks the view needs, plus one past each side, that aren't in or on
// their way, and never past the file's end once its length is known.
const listMissing = (
  fetching: ChunkFetching,
  pending: ReadonlySet<string>,
) => {
  const { mediaId, first, last, store } = fetching;
  const isSameFile = store.mediaId === mediaId;
  const count = (isSameFile && store.chunkCount) || Infinity;
  const wanted = listIndexes(first - 1, Math.min(last + 1, count - 1));
  return wanted.filter((index) => {
    const isKnown = isSameFile && store.chunks.has(index);
    return !isKnown && !pending.has(`${mediaId}:${index}`);
  });
};

// Every reply is kept, even once the view has moved on: dropping replies
// that came back after a newer render left a scrolling view waiting on
// chunks it had already asked for, drawn coarse in the meantime. A failed
// reply isn't asked for again until the view moves.
const useChunkFetching = (fetching: ChunkFetching) => {
  const pending = useRef(new Set<string>());
  const { mediaId, first, last, store, setStore } = fetching;
  useEffect(() => {
    if (first < 0) return;
    const current = {
      mediaId,
      first,
      last,
      store,
      setStore,
    };
    const missing = listMissing(current, pending.current);
    if (missing.length === 0) return;
    const keys = missing.map((index) => `${mediaId}:${index}`);
    keys.forEach((key) => pending.current.add(key));
    const requests = missing.map((index) => fetchChunk(mediaId, index));
    void Promise.all(requests).then((fetched) => {
      keys.forEach((key) => pending.current.delete(key));
      if (fetched.every((item) => item === null)) return;
      setStore((current) => {
        const isSameFile = current.mediaId === mediaId;
        const empty = { mediaId, chunks: new Map(), chunkCount: null };
        return addChunks(isSameFile ? current : empty, fetched, first);
      });
    });
  }, [mediaId, first, last, store, setStore]);
};

// The samples behind the view (a whole number of chunks) for the exact
// waveform (DECISIONS #130); null until they're in, or when the view shows
// too much audio to need them. With a chunk past each side in, a small
// scroll or zoom out is already covered and draws without a gap.
const useSampleWindow = (
  mediaId: string,
  range: SampleRange | null,
  laneCount: number,
) => {
  const [store, setStore] = useState<ChunkStore>({
    mediaId,
    chunks: new Map(),
    chunkCount: null,
  });
  const first = range ? Math.floor(range.start / chunkSamples) : -1;
  const last = range ? Math.floor((range.end - 1) / chunkSamples) : -1;
  useChunkFetching({
    mediaId,
    first,
    last,
    store,
    setStore,
  });
  return useMemo(() => {
    if (first < 0 || store.mediaId !== mediaId) return null;
    return joinView(store, { first, last }, laneCount);
  }, [store, mediaId, first, last, laneCount]);
};

export type { SampleWindow };
export default useSampleWindow;
