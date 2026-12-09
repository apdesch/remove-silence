import type { TapeState } from "./handleTapeMessage";
import type { ScrubGlide } from "./nextGlide";

import glidePosition from "./glidePosition";
import tapeSampleRate from "./tapeSampleRate";

// How long the tape takes to close the gap to the gliding target, and how
// fast it may go doing it (DECISIONS #129).
const chaseSeconds = 0.015;
// With Tape-style pitch the rate is the pitch. The pointer moves in whole
// pixels at uneven times, so each step would be a surge in pitch: the
// target eases over 100 ms here and the rate follows it over 30 ms
// (smoothRate), two stages that smooth the steps away, and the gap closes
// gently.
const tapeChaseSeconds = 0.2;
const easeSeconds = 0.1;
// Easing never quite reaches zero, and a tape creeping on at a few
// thousandths of normal speed hums; this close and this slow, it stops.
const landedSamples = tapeSampleRate * 0.001;
const landedSpeed = 0.01;
// Easing would wind the tape down slowly after the hand stops; like
// Reaper, the sound stops with the hand instead: still this long, the
// tape fades out and moves to the pointer.
const stillSeconds = 0.04;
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

const chaseRate = (state: TapeState, glide: ScrubGlide) => {
  const closing = state.isTapePitch ? tapeChaseSeconds : chaseSeconds;
  const gap = glidePosition(glide) - state.position;
  const rate = glideRate(glide) + gap / (closing * tapeSampleRate);
  return Math.min(Math.max(rate, -topSpeed), topSpeed);
};

const isLanded = (state: TapeState, glide: ScrubGlide) => {
  const isNear = Math.abs(glide.to - state.position) < landedSamples;
  const isSlow = Math.abs(state.rate) < landedSpeed;
  return state.isTapePitch && isNear && isSlow;
};

const easeRate = (state: TapeState, target: number, seconds: number) => {
  const amount = 1 - Math.exp(-seconds / easeSeconds);
  return state.targetRate + (target - state.targetRate) * amount;
};

const nextRates = (state: TapeState, glide: ScrubGlide, seconds: number) => {
  if (isLanded(state, glide)) return { rate: 0, targetRate: 0 };
  const target = chaseRate(state, glide);
  if (!state.isTapePitch) return { rate: target, targetRate: target };
  return { rate: state.rate, targetRate: easeRate(state, target, seconds) };
};

const isHandStill = (state: TapeState, glide: ScrubGlide) => {
  const isStill = glide.age >= glide.length + stillSeconds;
  const isAway = Math.abs(glide.to - state.position) >= landedSamples;
  return state.isTapePitch && isStill && isAway && !state.isStopping;
};

const stopAt = (state: TapeState, glide: ScrubGlide): TapeState => ({
  ...state,
  isStopping: true,
  jump: { position: glide.to, rate: 0 },
});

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

// While scrubbing, each block (seconds long) aims the rate at the
// target's glide speed plus what closes the gap to it, so the tape moves
// steadily with the hand and stops on the pointer. At normal pitch the
// rate steps there at once: grains read at 1× whatever the rate, so a
// step never sounds. With Tape-style pitch it eases the target instead,
// and the sound stops when the hand does.
const chasePointer = (state: TapeState, seconds: number): TapeState => {
  const glide = state.chase;
  if (glide === null) return state;
  const distance = glide.to - state.position;
  const isFling = Math.abs(distance) > jumpSamples && !state.isStopping;
  if (isFling) return flingTo(state, glide);
  if (isHandStill(state, glide)) return stopAt(state, glide);
  const aged = { ...glide, age: glide.age + seconds };
  return { ...state, ...nextRates(state, glide, seconds), chase: aged };
};

export default chasePointer;
