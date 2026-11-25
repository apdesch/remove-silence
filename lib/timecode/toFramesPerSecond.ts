import type { FrameRate } from "./isValidFrameRate";

const toFramesPerSecond = (rate: FrameRate) => {
  return rate.numerator / rate.denominator;
};

export default toFramesPerSecond;
