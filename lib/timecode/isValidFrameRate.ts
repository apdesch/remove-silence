type FrameRate = Readonly<{ numerator: number; denominator: number }>;

const isValidFrameRate = (rate: FrameRate) => {
  const { numerator, denominator } = rate;
  const areIntegers =
    Number.isSafeInteger(numerator) && Number.isSafeInteger(denominator);
  return areIntegers && numerator > 0 && denominator > 0;
};

export type { FrameRate };
export default isValidFrameRate;
