import type { ChunkFetcher } from "./createChunkFetcher";

import planChunks from "@/lib/tape/planChunks";

import createChunkFetcher from "./createChunkFetcher";

type TapePlace = Readonly<{ position: number; direction: number }>;

type ChunkLoader = Readonly<{
  loadAround: (port: MessagePort, place: TapePlace) => Promise<void>;
  setHeld: (starts: readonly number[]) => void;
  total: () => number;
}>;

// Dropped chunks are no longer pending either, so they can come back.
const dropChunks = (
  port: MessagePort,
  fetcher: ChunkFetcher,
  starts: readonly number[],
) => {
  fetcher.settle(starts);
  if (starts.length > 0) port.postMessage({ type: "drop", starts });
};

// Keeps the worklet holding the scrub audio around the tape: fetches what
// planChunks asks for and drops what it no longer needs.
const createChunkLoader = (mediaId: string): ChunkLoader => {
  const fetcher = createChunkFetcher(mediaId);
  let held: readonly number[] = [];

  // Resolves once the most urgent chunk is in; the rest follow behind.
  const loadAround = async (port: MessagePort, place: TapePlace) => {
    const known = [...new Set([...held, ...fetcher.pending()])];
    const totalSamples = fetcher.total();
    const plan = planChunks({ ...place, totalSamples, held: known });
    dropChunks(port, fetcher, plan.drop);
    const [first, ...rest] = plan.fetch;
    for (const range of rest) void fetcher.fetchInto(port, range);
    if (first) await fetcher.fetchInto(port, first);
  };

  const setHeld = (starts: readonly number[]) => {
    held = starts;
    fetcher.settle(starts);
  };

  return { loadAround, setHeld, total: fetcher.total };
};

export type { ChunkLoader };
export default createChunkLoader;
