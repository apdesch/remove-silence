import type { Chunk } from "@/lib/tape/planChunks";
import fetchScrubChunk from "./fetchScrubChunk";

// Fetches chunks into the worklet and learns the file's length from the
// first reply; until then the length counts as endless.
const createChunkFetcher = (mediaId: string) => {
  let totalSamples = Number.POSITIVE_INFINITY;
  const loading = new Set<number>();

  const fetchInto = async (port: MessagePort, range: Chunk) => {
    loading.add(range.start);
    const fetched = await fetchScrubChunk(mediaId, range);
    loading.delete(range.start);
    if (!fetched) return;
    totalSamples = fetched.totalSamples;
    const { chunk } = fetched;
    const transfer = [chunk.left.buffer, chunk.right.buffer];
    port.postMessage({ type: "load", chunk }, transfer);
  };

  return {
    fetchInto,
    loading: () => [...loading],
    total: () => totalSamples,
  };
};

export default createChunkFetcher;
