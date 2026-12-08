import type { TapeState } from "./handleTapeMessage";
import type { ScrubGlide } from "./nextGlide";

import glidePosition from "./glidePosition";
import tapeSampleRate from "./tapeSampleRate";

// How long the tape takes to close the gap to the gliding target, and how
// fast it may go doing it (DECISIONS #129).
const chaseSeconds = 0.015;
const topSpeed = 16;
// A fling farther than this jumps (fading out and in) rather than racing
// there, landing this far short so the last stretch is still heard.
const jumpSamples = tapeSampleRate;
const landingSamples = Math.round(tapeSampleRate * chaseSeconds);

// The glide's own speed while it lasts, as a rate.
const glideRate = (glide: ScrubGlide) => {
  if (glide.age >= glide.length) return 0;
  return (glide.to - glide.from) / (glide.length * tapeSampleRate);
};

const chaseRate = (glide: ScrubGlide, position: number) => {
  const gap = glidePosition(glide) - position;
  const rate = glideRate(glide) + gap / (chaseSeconds * tapeSampleRate);
  return Math.min(Math.max(rate, -topSpeed), topSpeed);
};

const flingTo = (state: TapeState, glide: ScrubGlide): TapeState => {
  const direction = Math.sign(glide.to - state.position);
  const position = glide.to - direction * landingSamples;
  return {
    ...state,
    isStopping: true,
    jump: { position, rate: 0 },
    chase: { ...glide, from: glide.to },
  };
};

// While scrubbing, each block (seconds long) sets the rate to the
// target's glide speed plus what closes the gap to it, so the tape moves
// steadily with the hand and stops on the pointer. No smoothing on top:
// grains read at 1× whatever the rate, so a step in it never clicks.
const chasePointer = (state: TapeState, seconds: number): TapeState => {
  const glide = state.chase;
  if (glide === null) return state;
  const distance = glide.to - state.position;
  const isFling = Math.abs(distance) > jumpSamples && !state.isStopping;
  if (isFling) return flingTo(state, glide);
  const rate = chaseRate(glide, state.position);
  const aged = { ...glide, age: glide.age + seconds };
  return {
    ...state,
    rate,
    targetRate: rate,
    chase: aged,
  };
};

export default chasePointer;
