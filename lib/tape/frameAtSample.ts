import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import tapeSampleRate from "./tapeSampleRate";

// The frame a tape position falls in, from the whole sample being played,
// in whole-number arithmetic.
const frameAtSample = (position: number, rate: FrameRate) => {
  const sample = Math.floor(position);
  const perFrame = tapeSampleRate * rate.denominator;
  return Math.floor((sample * rate.numerator) / perFrame);
};

export default frameAtSample;
