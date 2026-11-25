import tapeSampleRate from "./tapeSampleRate";

const catchUpSeconds = 0.05;
const topSpeed = 4;

// Scrubbing: the rate that brings the tape to the pointer in about 50 ms,
// within ±4×. A fast drag plays fast, a still pointer slows the sound to
// silence, and the tape never drifts from where the pointer is. Both
// positions are 48 kHz tape samples.
const followPointerRate = (pointer: number, tape: number) => {
  const rate = (pointer - tape) / (catchUpSeconds * tapeSampleRate);
  return Math.min(Math.max(rate, -topSpeed), topSpeed);
};

export default followPointerRate;
