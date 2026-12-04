import type { FrameRate } from "./isValidFrameRate";

import getTimebase from "./getTimebase";
import toFramesPerSecond from "./toFramesPerSecond";

const isDropFrameRate = (rate: FrameRate) => {
  const timebase = getTimebase(rate);
  const ntscRate = (timebase * 1000) / 1001;
  const exactRate = toFramesPerSecond(rate);
  const isNtsc = Math.abs(exactRate - ntscRate) < 0.001;
  return (timebase === 30 || timebase === 60) && isNtsc;
};

export default isDropFrameRate;
