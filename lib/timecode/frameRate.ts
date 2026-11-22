type FrameRate = Readonly<{ numerator: number; denominator: number }>;

const isValidFrameRate = (rate: FrameRate) =>
  Number.isSafeInteger(rate.numerator) &&
  Number.isSafeInteger(rate.denominator) &&
  rate.numerator > 0 &&
  rate.denominator > 0;

const getTimebase = (rate: FrameRate) => Math.round(rate.numerator / rate.denominator);

const secondsToFrames = (seconds: number, rate: FrameRate) =>
  Math.round((seconds * rate.numerator) / rate.denominator);

const framesToSeconds = (frameCount: number, rate: FrameRate) =>
  (frameCount * rate.denominator) / rate.numerator;

export type { FrameRate };
export { framesToSeconds, getTimebase, isValidFrameRate, secondsToFrames };
