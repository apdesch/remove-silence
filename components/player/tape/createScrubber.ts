import type { Tape } from "./createTape";

import tapeSampleRate from "@/lib/tape/tapeSampleRate";

type Seek = (seconds: number) => void;

// Where the pointer is: the frame to seek to, and the exact place the
// tape chases.
type ScrubPoint = Readonly<{ seconds: number; exact: number }>;

type Scrubber = Readonly<{
  start: (point: ScrubPoint, seek: Seek) => void;
  move: (point: ScrubPoint) => void;
  end: () => void;
}>;

// No drag; starting while the tape fetches its first chunk; or the tape
// chasing the pointer.
type Mode = "idle" | "starting" | "tape";

const toSample = (seconds: number) => Math.round(seconds * tapeSampleRate);
const ignore = () => undefined;

const playFrom = (
  tape: Tape | null,
  sample: number,
  onReady: (isPlaying: boolean) => void,
) => {
  if (!tape) return onReady(false);
  void tape.play(sample, 0).then(onReady);
};

// Scrubbing on a tape that chases the pointer at normal pitch, backward
// too, and falls silent when the hand stops (DECISIONS #129). The
// playhead follows the pointer itself; the tape lands on it within about
// 15 ms, so whenever the hand stops, what's shown is what's heard. The
// drag starts 3 px from the press (useScrubDrag).
const createScrubber = (readTape: () => Tape | null): Scrubber => {
  let pointer: ScrubPoint = { seconds: 0, exact: 0 };
  let [seek, mode]: [Seek, Mode] = [ignore, "idle"];
  const chase = () => readTape()?.chase(toSample(pointer.exact));
  const begin = (isPlaying: boolean) => {
    if (mode === "idle") return void readTape()?.stop();
    if (isPlaying) mode = "tape";
    return isPlaying && chase();
  };
  return {
    start: (point, nextSeek) => {
      [pointer, seek, mode] = [point, nextSeek, "starting"];
      seek(point.seconds);
      playFrom(readTape(), toSample(point.exact), begin);
    },
    move: (point) => {
      pointer = point;
      seek(point.seconds);
      if (mode === "tape") chase();
    },
    end: () => {
      mode = "idle";
      void readTape()?.stop();
    },
  };
};

export type { ScrubPoint, Seek };
export default createScrubber;
