import type { FrameRate } from "./isValidFrameRate";

const secondsToFrames = (seconds: number, rate: FrameRate) => {
  return Math.round((seconds * rate.numerator) / rate.denominator);
};

export default secondsToFrames;
