import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import tapeSampleRate from "./tapeSampleRate";

// The tape sample halfway through a frame, where a handover starts, in
// whole-number arithmetic so it never lands on the frame before.
const sampleAtFrameMiddle = (frame: number, rate: FrameRate) => {
  const samples = (2 * frame + 1) * tapeSampleRate * rate.denominator;
  return Math.floor(samples / (2 * rate.numerator));
};

export default sampleAtFrameMiddle;
