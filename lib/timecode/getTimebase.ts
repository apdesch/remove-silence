import type { FrameRate } from "./isValidFrameRate";

const getTimebase = (rate: FrameRate) => {
  return Math.round(rate.numerator / rate.denominator);
};

export default getTimebase;
