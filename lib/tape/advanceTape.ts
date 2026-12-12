import type { TapeJump, TapeState } from "./handleTapeMessage";

import advanceGrains from "./advanceGrains";
import easeScrubLevel from "./easeScrubLevel";
import freshGrains from "./freshGrains";
import smoothRate from "./smoothRate";
import tapeStep from "./tapeStep";

type Advance = Readonly<{ state: TapeState; isDone: boolean }>;

const fadeSeconds = 0.005;

const nextGain = (state: TapeState, frames: number, contextRate: number) => {
  const change = frames / (fadeSeconds * contextRate);
  if (state.isStopping) return Math.max(state.gain - change, 0);
  return Math.min(state.gain + change, 1);
};

// A scrub held at the file's start or end stays there, silent, ready to
// follow the hand back: only playback ends by running off the file.
const nextPosition = (state: TapeState, frames: number, rate: number) => {
  const position = state.position + tapeStep(state.rate, rate) * frames;
  const isPastEdge = position < 0 || position >= state.totalSamples;
  const clamped = Math.min(Math.max(position, 0), state.totalSamples);
  return { position: clamped, isOffFile: isPastEdge && state.chase === null };
};

// The faded-out tape picks up silent at the new place and fades back in.
const jumpTo = (state: TapeState, jump: TapeJump): TapeState => ({
  ...state,
  position: jump.position,
  rate: jump.rate,
  targetRate: jump.rate,
  gain: 0,
  isStopping: false,
  jump: null,
  grains: freshGrains(jump.position, jump.rate),
  scrubLevel: 0,
  end: jump.end ?? null,
});

const moveOn = (state: TapeState, frames: number, contextRate: number) => {
  const { position, isOffFile } = nextPosition(state, frames, contextRate);
  const seconds = frames / contextRate;
  const step = tapeStep(state.rate, contextRate);
  const oneX = tapeStep(1, contextRate);
  const motion = { start: state.position, step, oneX };
  const moved = {
    position,
    grains: advanceGrains(state.grains, frames, motion),
    gain: nextGain(state, frames, contextRate),
    rate: smoothRate(state.rate, state.targetRate, seconds),
    scrubLevel: easeScrubLevel(state, seconds),
  };
  return { moved, isOffFile };
};

// A frame step's sound fades out just in time to end with its frame.
const withEnd = (state: TapeState, frames: number, contextRate: number) => {
  if (state.end === null) return state;
  const fadeFrames = fadeSeconds * contextRate + frames;
  const left = state.end - state.position;
  const isEnding = left <= tapeStep(state.rate, contextRate) * fadeFrames;
  return isEnding ? { ...state, isStopping: true } : state;
};

// One block on: the position moves at this block's rate, then the rate
// eases toward its target and the fade moves on. A finished fade-out
// with a jump queued picks up at the jump; otherwise running off either
// end of the file, or finishing a stop's fade, ends playback.
const advanceTape = (
  from: TapeState,
  frames: number,
  contextRate: number,
): Advance => {
  const state = withEnd(from, frames, contextRate);
  const { moved, isOffFile } = moveOn(state, frames, contextRate);
  const isFaded = state.isStopping && moved.gain === 0;
  const jumped = isFaded && state.jump ? jumpTo(state, state.jump) : null;
  if (jumped) return { state: jumped, isDone: false };
  const isDone = isOffFile || isFaded;
  return { state: { ...state, ...moved, isPlaying: !isDone }, isDone };
};

export default advanceTape;
