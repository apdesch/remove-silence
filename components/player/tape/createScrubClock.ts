import extrapolatePosition, {
  type TapeAnchor,
} from "@/lib/tape/extrapolatePosition";

type ScrubClock = Readonly<{
  run: (position: number, rate: number) => void;
  position: () => number | null;
}>;

// The scrub tape's own clock: nothing shows its time (the playhead follows
// the pointer), so it only remembers the last reported place to say where
// the tape is now, in samples.
const createScrubClock = (): ScrubClock => {
  let anchor: TapeAnchor | null = null;
  return {
    run: (position, rate) => {
      anchor = { position, rate, at: performance.now() };
    },
    position: () => {
      return anchor ? extrapolatePosition(anchor, performance.now()) : null;
    },
  };
};

export type { ScrubClock };
export default createScrubClock;
