import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

// The first audio sample at or after a frame's start, in whole-number
// arithmetic: 29.97 fps frames are 1,601.6 samples long, so a float
// product could round to the sample before.
const sampleAtFrameStart = (
  frame: number,
  rate: FrameRate,
  sampleRate: number,
) => {
  const samples = frame * sampleRate * rate.denominator;
  return Math.ceil(samples / rate.numerator);
};

export default sampleAtFrameStart;
