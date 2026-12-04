import type { TapeChunk } from "@/lib/tape/handleTapeMessage";
import type { Chunk } from "@/lib/tape/planChunks";

import decodeScrubPcm from "@/lib/tape/decodeScrubPcm";
import readTotalSamples from "@/lib/tape/readTotalSamples";

type FetchedChunk = Readonly<{ chunk: TapeChunk; totalSamples: number }>;

const requestRange = (mediaId: string, range: Chunk) => {
  const headers = { range: `bytes=${range.start * 4}-${range.end * 4 - 1}` };
  return fetch(`/api/media/${mediaId}/scrub`, { headers }).catch(() => null);
};

// The first request of a file decodes its scrub audio on the server, so it
// can take a few seconds; the reply also says how long the file is.
const fetchScrubChunk = async (
  mediaId: string,
  range: Chunk,
): Promise<FetchedChunk | null> => {
  const response = await requestRange(mediaId, range);
  if (response?.status !== 206) return null;

  const total = readTotalSamples(response.headers.get("content-range"));
  if (total === null) return null;

  const { left, right } = decodeScrubPcm(await response.arrayBuffer());
  return { chunk: { start: range.start, left, right }, totalSamples: total };
};

export default fetchScrubChunk;
