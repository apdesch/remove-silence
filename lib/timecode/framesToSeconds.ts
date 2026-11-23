import type { FrameRate } from "./isValidFrameRate";

const framesToSeconds = (frameCount: number, rate: FrameRate) => {
  return (frameCount * rate.denominator) / rate.numerator;
};

export default framesToSeconds;
