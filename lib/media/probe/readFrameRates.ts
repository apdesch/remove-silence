import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ProbeStream } from "./probeSchema";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import parseFrameRate from "./parseFrameRate";

const variableFrameRateTolerance = 0.01;

const ratesDiffer = (first: FrameRate, second: FrameRate) => {
  const difference = toFramesPerSecond(first) - toFramesPerSecond(second);
  return Math.abs(difference) > variableFrameRateTolerance;
};

// The stream's frame rate. When the real and average rates differ the
// video is variable frame rate, and the average is the one to count with.
// The nominal rate is what editors read such a file at.
const readFrameRates = (stream: ProbeStream) => {
  const realRate = parseFrameRate(stream.r_frame_rate);
  const averageRate = parseFrameRate(stream.avg_frame_rate);
  const hasBothRates = realRate !== null && averageRate !== null;
  const isVariableFrameRate =
    hasBothRates && ratesDiffer(realRate, averageRate);
  const steadyRate = realRate ?? averageRate;
  return {
    frameRate: isVariableFrameRate ? averageRate : steadyRate,
    nominalFrameRate: steadyRate,
    isVariableFrameRate,
  };
};

export default readFrameRates;
