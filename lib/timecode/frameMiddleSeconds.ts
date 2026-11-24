import type { FrameRate } from "./isValidFrameRate";

// The time halfway through a frame. Seeking there shows exactly that frame:
// a seek to its very start can come back a hair earlier (2.05 s is stored as
// 2.0499…) and display the frame before.
const frameMiddleSeconds = (frame: number, rate: FrameRate) => {
  return ((frame + 0.5) * rate.denominator) / rate.numerator;
};

export default frameMiddleSeconds;
