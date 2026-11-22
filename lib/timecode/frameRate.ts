type FrameRate = Readonly<{ numerator: number; denominator: number }>;

const isValidFrameRate = (rate: FrameRate) => {
  const { numerator, denominator } = rate;
  const areIntegers =
    Number.isSafeInteger(numerator) && Number.isSafeInteger(denominator);
  return areIntegers && numerator > 0 && denominator > 0;
};

const getTimebase = (rate: FrameRate) => {
  return Math.round(rate.numerator / rate.denominator);
};

const isDropFrameRate = (rate: FrameRate) => {
  const timebase = getTimebase(rate);
  const ntscRate = (timebase * 1000) / 1001;
  const exactRate = rate.numerator / rate.denominator;
  const isNtsc = Math.abs(exactRate - ntscRate) < 0.001;
  return (timebase === 30 || timebase === 60) && isNtsc;
};

const secondsToFrames = (seconds: number, rate: FrameRate) => {
  return Math.round((seconds * rate.numerator) / rate.denominator);
};

const framesToSeconds = (frameCount: number, rate: FrameRate) => {
  return (frameCount * rate.denominator) / rate.numerator;
};

export type { FrameRate };
export {
  framesToSeconds,
  getTimebase,
  isDropFrameRate,
  isValidFrameRate,
  secondsToFrames,
};
