import type { FrameRate } from "./isValidFrameRate";

import toFramesPerSecond from "./toFramesPerSecond";

const getTimebase = (rate: FrameRate) => {
  return Math.round(toFramesPerSecond(rate));
};

export default getTimebase;
