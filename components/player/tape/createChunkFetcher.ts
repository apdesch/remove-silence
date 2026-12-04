import type { Chunk } from "@/lib/tape/planChunks";

import fetchScrubChunk from "./fetchScrubChunk";

type ChunkFetcher = Readonly<{
  fetchInto: (port: MessagePort, range: Chunk) => Promise<void>;
  pending: () => number[];
  settle: (starts: readonly number[]) => void;
  total: () => number;
}>;

// Fetches chunks into the worklet and learns the file's length from the
// first reply; until then the length counts as endless. A chunk stays
// pending until the worklet confirms it holds it (settle), so it isn't
// fetched again in between.
const createChunkFetcher = (mediaId: string): ChunkFetcher => {
  let totalSamples = Number.POSITIVE_INFINITY;
  const pending = new Set<number>();

  const fetchInto = async (port: MessagePort, range: Chunk) => {
    pending.add(range.start);
    const fetched = await fetchScrubChunk(mediaId, range);
    if (!fetched) return void pending.delete(range.start);
    totalSamples = fetched.totalSamples;
    const { chunk } = fetched;
    const transfer = [chunk.left.buffer, chunk.right.buffer];
    port.postMessage({ type: "load", chunk }, transfer);
  };

  return {
    fetchInto,
    pending: () => [...pending],
    settle: (starts) => starts.forEach((start) => pending.delete(start)),
    total: () => totalSamples,
  };
};

export type { ChunkFetcher };
export default createChunkFetcher;
