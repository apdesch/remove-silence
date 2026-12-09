import { useEffect, useRef, useState } from "react";

import type { TapeChunk } from "@/lib/tape/handleTapeMessage";
import type { SampleRange } from "@/lib/waveform/visibleSampleRange";

import fetchScrubChunk from "./tape/fetchScrubChunk";

// The scrub audio's samples behind the view, one array per waveform lane
// (left and right, or their mix for one lane), from sample `start`.
type SampleWindow = Readonly<{ start: number; lanes: readonly Float32Array[] }>;

// Kept with its file, so another file's samples are never drawn.
type ShownWindow = Readonly<{ mediaId: string; samples: SampleWindow | null }>;

type ChunkCache = { mediaId: string; chunks: Map<number, TapeChunk> };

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

const fetchChunk = async (cache: ChunkCache, index: number) => {
  const known = cache.chunks.get(index);
  if (known) return known;
  const start = index * chunkSamples;
  const range = { index, start, end: start + chunkSamples };
  const fetched = await fetchScrubChunk(cache.mediaId, range);
  if (fetched) cache.chunks.set(index, fetched.chunk);
  return fetched?.chunk ?? null;
};

// Drops the chunks farthest from the view once there are too many.
const trimCache = (cache: ChunkCache, first: number) => {
  const byDistance = [...cache.chunks.keys()].sort((one, other) => {
    return Math.abs(other - first) - Math.abs(one - first);
  });
  const extra = byDistance.slice(0, cache.chunks.size - keptChunks);
  for (const index of extra) cache.chunks.delete(index);
};

const loadWindow = async (cache: ChunkCache, first: number, last: number) => {
  const indexes = [];
  for (let index = first; index <= last; index += 1) indexes.push(index);
  const chunks = await Promise.all(indexes.map((index) => {
    return fetchChunk(cache, index);
  }));
  trimCache(cache, first);
  const loaded = chunks.filter((chunk) => chunk !== null);
  return loaded.length === chunks.length ? loaded : null;
};

// Fetches the samples behind the view (a whole number of chunks) for the
// exact waveform (DECISIONS #130); null until they're in, or when the view
// shows too much audio to need them.
const useSampleWindow = (
  mediaId: string,
  range: SampleRange | null,
  laneCount: number,
) => {
  const cache = useRef<ChunkCache>({ mediaId, chunks: new Map() });
  const [shown, setShown] = useState<ShownWindow | null>(null);
  const first = range ? Math.floor(range.start / chunkSamples) : -1;
  const last = range ? Math.floor((range.end - 1) / chunkSamples) : -1;
  useEffect(() => {
    const isOtherFile = cache.current.mediaId !== mediaId;
    if (isOtherFile) cache.current = { mediaId, chunks: new Map() };
    if (first < 0) return;
    let isCurrent = true;
    void loadWindow(cache.current, first, last).then((chunks) => {
      if (!isCurrent) return;
      const samples = chunks ? joinChunks(chunks, laneCount) : null;
      setShown({ mediaId, samples });
    });
    return () => {
      isCurrent = false;
    };
  }, [mediaId, first, last, laneCount]);
  const isShown = first >= 0 && shown?.mediaId === mediaId;
  return isShown ? shown.samples : null;
};

export type { SampleWindow };
export default useSampleWindow;
