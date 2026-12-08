import type { TapeState } from "./handleTapeMessage";

// Below a hundredth of normal speed a scrub falls silent, rather than
// buzzing on one grain while the hand holds still; a slow hand creeping
// a pixel at a time still sounds.
const silentSpeed = 1 / 100;
// Eased, so a scrub fades in and out over about 10 ms instead of
// switching within one block, which pops.
const timeConstantSeconds = 0.01;

// The scrub's level, from 0 to 1, one block (seconds long) on.
const easeScrubLevel = (state: TapeState, seconds: number) => {
  const target = Math.min(Math.abs(state.rate) / silentSpeed, 1);
  const amount = 1 - Math.exp(-seconds / timeConstantSeconds);
  return state.scrubLevel + (target - state.scrubLevel) * amount;
};

export default easeScrubLevel;
