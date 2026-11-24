import toFramesPerSecond from "./toFramesPerSecond";
import type { FrameRate } from "./isValidFrameRate";

// A frame is on screen from its start until the next one, so round down.
// The nudge keeps 0.04 s at 25 fps (0.99999… frames in floating point)
// from landing on the frame before.
const frameNudge = 1e-6;

// The frame showing at a time.
const frameAtSeconds = (seconds: number, rate: FrameRate) => {
  return Math.floor(seconds * toFramesPerSecond(rate) + frameNudge);
};

export default frameAtSeconds;
