import type { FrameRate } from "./isValidFrameRate";

// Audio has no frames, so its timecode counts hundredths of a second,
// the same step detection snaps audio-only edges to.
const audioOnlyFrameRate: FrameRate = { numerator: 100, denominator: 1 };

export default audioOnlyFrameRate;
