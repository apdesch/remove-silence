import followPointerRate from "@/lib/tape/followPointerRate";
import type { Tape } from "./createTape";
import type { ScrubClock } from "./createScrubClock";
import createFrameLoop from "./createFrameLoop";

type Scrubber = Readonly<{
  start: (sample: number) => void;
  move: (sample: number) => void;
  end: () => void;
}>;

const steer = (tape: Tape | null, clock: ScrubClock, aim: number | null) => {
  const position = clock.position();
  if (aim === null || !tape) return false;
  if (position !== null) tape.setRate(followPointerRate(aim, position));
  return true;
};

// Drag scrubbing: the tape starts still under the pointer, and every
// animation frame its rate is set to catch up with where the pointer is
// (followPointerRate); the worklet eases each change.
const createScrubber = (readTape: () => Tape | null, clock: ScrubClock) => {
  let pointer: number | null = null;
  const loop = createFrameLoop(() => steer(readTape(), clock, pointer));
  const start = (sample: number) => {
    pointer = sample;
    void readTape()?.play(sample, 0).then((ok) => ok && loop.start());
  };
  const scrubber: Scrubber = {
    start,
    move: (sample) => {
      pointer = sample;
    },
    end: () => {
      pointer = null;
      void readTape()?.stop();
    },
  };
  return scrubber;
};

export default createScrubber;
