import type { FrameRate } from "./isValidFrameRate";

import toFramesPerSecond from "./toFramesPerSecond";

// A frame is on screen from its start until the next one, so round down.
// The nudge keeps 0.04 s at 25 fps (0.99999… frames in floating point)
// from landing on the frame before.
const frameNudge = 1e-6;

const frameAtSeconds = (seconds: number, rate: FrameRate) => {
  return Math.floor(seconds * toFramesPerSecond(rate) + frameNudge);
};

export default frameAtSeconds;
