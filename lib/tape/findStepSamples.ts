import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import tapeSampleRate from "./tapeSampleRate";

type SampleRange = Readonly<{ start: number; end: number }>;

// An audio file's step is 10 ms, too short to make out, so it plays 40 ms,
// about a video frame's worth.
const audioSamples = tapeSampleRate / 25;

// The first tape sample that falls in a frame, the other way round from
// frameAtSample, in whole-number arithmetic.
const firstSample = (frame: number, rate: FrameRate) => {
  const samples = frame * tapeSampleRate * rate.denominator;
  return Math.ceil(samples / rate.numerator);
};

// What a frame step plays: a video frame's own samples, from its first up
// to the next frame's first; in an audio file, 40 ms from the step.
const findStepSamples = (
  frame: number,
  rate: FrameRate,
  hasVideo: boolean,
): SampleRange => {
  const start = firstSample(frame, rate);
  const end = hasVideo ? firstSample(frame + 1, rate) : start + audioSamples;
  return { start, end };
};

export type { SampleRange };
export default findStepSamples;
