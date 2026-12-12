import { useEffect, useMemo, useState } from "react";

import type { Dispatch, SetStateAction } from "react";
import type { TapeChunk } from "@/lib/tape/handleTapeMessage";
import type { SampleRange } from "@/lib/waveform/visibleSampleRange";

import fetchScrubChunk from "./tape/fetchScrubChunk";

// The scrub audio's samples behind the view, one array per waveform lane
// (left and right, or their mix for one lane), from sample `start`.
type SampleWindow = Readonly<{ start: number; lanes: readonly Float32Array[] }>;

// The chunks fetched so far, kept with their file so another file's samples
// are never drawn, and in state so a view they already cover is drawn from
// them in the same render, never a frame later.
type ChunkStore = Readonly<{
  mediaId: string;
  chunks: ReadonlyMap<number, TapeChunk>;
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

type FetchedChunk = Readonly<{ index: number; chunk: TapeChunk }> | null;

const fetchChunk = async (
  mediaId: string,
  index: number,
): Promise<FetchedChunk> => {
  const start = index * chunkSamples;
  const range = { index, start, end: start + chunkSamples };
  const fetched = await fetchScrubChunk(mediaId, range);
  return fetched && { index, chunk: fetched.chunk };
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
  const byDistance = [...chunks.keys()].sort((one, other) => {
    return Math.abs(other - first) - Math.abs(one - first);
  });
  const extra = byDistance.slice(0, chunks.size - keptChunks);
  extra.forEach((index) => chunks.delete(index));
  return { mediaId: store.mediaId, chunks };
};

const listIndexes = (first: number, last: number) => {
  const from = Math.max(first, 0);
  const count = Math.max(last - from + 1, 0);
  return Array.from({ length: count }, (_, offset) => from + offset);
};

const joinView = (
  store: ChunkStore,
  indexes: readonly number[],
  laneCount: number,
) => {
  const chunks = indexes.map((index) => store.chunks.get(index));
  const loaded = chunks.filter((chunk) => chunk !== undefined);
  if (indexes.length === 0 || loaded.length < indexes.length) return null;
  return joinChunks(loaded, laneCount);
};

type ChunkFetching = Readonly<{
  mediaId: string;
  first: number;
  last: number;
  known: ReadonlyMap<number, TapeChunk> | null;
  setStore: Dispatch<SetStateAction<ChunkStore>>;
}>;

// Fetches the chunks the view needs, plus one past each side, that aren't
// in yet.
const useChunkFetching = (fetching: ChunkFetching) => {
  const { mediaId, first, last, known, setStore } = fetching;
  useEffect(() => {
    if (first < 0) return;
    let isCurrent = true;
    const wanted = listIndexes(first - 1, last + 1);
    const missing = wanted.filter((index) => !known?.has(index));
    if (missing.length === 0) return;
    const requests = missing.map((index) => fetchChunk(mediaId, index));
    void Promise.all(requests).then((fetched) => {
      if (!isCurrent) return;
      setStore((current) => {
        const isSameFile = current.mediaId === mediaId;
        const base = isSameFile ? current : { mediaId, chunks: new Map() };
        return addChunks(base, fetched, first);
      });
    });
    return () => {
      isCurrent = false;
    };
  }, [mediaId, first, last, known, setStore]);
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
  });
  const first = range ? Math.floor(range.start / chunkSamples) : -1;
  const last = range ? Math.floor((range.end - 1) / chunkSamples) : -1;
  const known = store.mediaId === mediaId ? store.chunks : null;
  useChunkFetching({
    mediaId,
    first,
    last,
    known,
    setStore,
  });
  return useMemo(() => {
    if (first < 0 || store.mediaId !== mediaId) return null;
    return joinView(store, listIndexes(first, last), laneCount);
  }, [store, mediaId, first, last, laneCount]);
};

export type { SampleWindow };
export default useSampleWindow;
