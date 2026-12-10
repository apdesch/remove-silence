import { useRef } from "react";

import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Tape } from "./createTape";

import findStepSamples from "@/lib/tape/findStepSamples";

type StepSetup = Readonly<{ rate: FrameRate; hasVideo: boolean }>;

// The first step in a file has to fetch its sound. Later than this, it
// would play over nothing, so it's dropped.
const latestMilliseconds = 250;
// Long enough for the meter to draw the frame's level at least once.
const heardMilliseconds = 60;

// A frame step's sound, on the scrub's tape.
const useStepSound = (tape: RefObject<Tape | null>, setup: StepSetup) => {
  const lateTimer = useRef(0);
  const steppedAt = useRef(-Infinity);
  const forget = () => window.clearTimeout(lateTimer.current);
  return {
    // A drag takes the tape over, so a step still waiting won't stop it.
    forget,
    step: (frame: number) => {
      forget();
      steppedAt.current = performance.now();
      const drop = () => void tape.current?.stop();
      const timer = window.setTimeout(drop, latestMilliseconds);
      lateTimer.current = timer;
      const range = findStepSamples(frame, setup.rate, setup.hasVideo);
      const keep = () => window.clearTimeout(timer);
      void tape.current?.playRange(range).then(keep);
    },
    isStepping: () => {
      return performance.now() - steppedAt.current < heardMilliseconds;
    },
  };
};

export default useStepSound;
