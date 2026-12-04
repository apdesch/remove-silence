import type { TapeAnchor } from "@/lib/tape/extrapolatePosition";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import extrapolatePosition from "@/lib/tape/extrapolatePosition";
import frameAtSample from "@/lib/tape/frameAtSample";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";

import createFrameLoop from "./createFrameLoop";
import createListeners from "./createListeners";

type TapeClock = Readonly<{
  subscribe: (listener: () => void) => () => void;
  read: () => number | null;
  run: (position: number, rate: number) => void;
  halt: () => void;
}>;

const frameSecondsAt = (anchor: TapeAnchor, frameRate: FrameRate) => {
  const position = extrapolatePosition(anchor, performance.now());
  return frameMiddleSeconds(frameAtSample(position, frameRate), frameRate);
};

// Where the tape is, for everything that shows time. It reads like an
// external store: read() gives the middle of the tape's current frame, or
// null when the tape is still, and changes once per animation frame.
const createTapeClock = (frameRate: FrameRate): TapeClock => {
  const listeners = createListeners();
  let anchor: TapeAnchor | null = null;
  let seconds: number | null = null;
  const loop = createFrameLoop(() => {
    seconds = anchor ? frameSecondsAt(anchor, frameRate) : null;
    listeners.notify();
    return anchor !== null;
  });
  const follow = (next: TapeAnchor | null) => {
    anchor = next;
    loop.start();
  };
  return {
    subscribe: listeners.subscribe,
    read: () => seconds,
    run: (position, rate) => follow({ position, rate, at: performance.now() }),
    halt: () => follow(null),
  };
};

export type { TapeClock };
export default createTapeClock;
