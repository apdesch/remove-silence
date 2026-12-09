import type { TapeState } from "./handleTapeMessage";

// The tape's level after its fades: while scrubbing, also its speed's
// level (easeScrubLevel), so a still hand is silent.
const audibleGain = (state: TapeState) => {
  if (state.chase === null) return state.gain;
  return state.gain * state.scrubLevel;
};

export default audibleGain;
