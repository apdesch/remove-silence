type FrameRate = Readonly<{ numerator: number; denominator: number }>;

const isValidFrameRate = (rate: FrameRate) =>
  Number.isSafeInteger(rate.numerator) &&
  Number.isSafeInteger(rate.denominator) &&
  rate.numerator > 0 &&
  rate.denominator > 0;

const getTimebase = (rate: FrameRate) => Math.round(rate.numerator / rate.denominator);

const isDropFrameRate = (rate: FrameRate) => {
  const timebase = getTimebase(rate);
  const ntscRate = (timebase * 1000) / 1001;
  return (timebase === 30 || timebase === 60) && Math.abs(rate.numerator / rate.denominator - ntscRate) < 0.001;
};

const secondsToFrames = (seconds: number, rate: FrameRate) =>
  Math.round((seconds * rate.numerator) / rate.denominator);

const framesToSeconds = (frameCount: number, rate: FrameRate) =>
  (frameCount * rate.denominator) / rate.numerator;

export type { FrameRate };
export { framesToSeconds, getTimebase, isDropFrameRate, isValidFrameRate, secondsToFrames };
