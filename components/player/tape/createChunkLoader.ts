import planChunks from "@/lib/tape/planChunks";
import createChunkFetcher from "./createChunkFetcher";

type TapePlace = Readonly<{ position: number; direction: number }>;
type ChunkLoader = Readonly<{
  loadAround: (port: MessagePort, place: TapePlace) => Promise<void>;
  setHeld: (starts: readonly number[]) => void;
  total: () => number;
}>;

// Keeps the worklet holding the scrub audio around the tape: fetches what
// planChunks asks for and drops what it no longer needs.
const createChunkLoader = (mediaId: string): ChunkLoader => {
  const fetcher = createChunkFetcher(mediaId);
  let held: readonly number[] = [];

  // Resolves once the most urgent chunk is in; the rest follow behind.
  const loadAround = async (port: MessagePort, place: TapePlace) => {
    const known = [...held, ...fetcher.loading()];
    const totalSamples = fetcher.total();
    const plan = planChunks({ ...place, totalSamples, held: known });
    const { drop } = plan;
    if (drop.length > 0) port.postMessage({ type: "drop", starts: drop });
    const [first, ...rest] = plan.fetch;
    for (const range of rest) void fetcher.fetchInto(port, range);
    if (first) await fetcher.fetchInto(port, first);
  };

  const setHeld = (starts: readonly number[]) => {
    held = starts;
  };

  return { loadAround, setHeld, total: fetcher.total };
};

export type { ChunkLoader };
export default createChunkLoader;
