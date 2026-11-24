import type { TapeState } from "./handleTapeMessage";
import smoothRate from "./smoothRate";
import tapeStep from "./tapeStep";

type Advance = Readonly<{ state: TapeState; isDone: boolean }>;

const fadeSeconds = 0.005;

const nextGain = (state: TapeState, frames: number, contextRate: number) => {
  const change = frames / (fadeSeconds * contextRate);
  if (state.isStopping) return Math.max(state.gain - change, 0);
  return Math.min(state.gain + change, 1);
};

const nextPosition = (state: TapeState, frames: number, rate: number) => {
  const position = state.position + tapeStep(state.rate, rate) * frames;
  const isOffFile = position < 0 || position >= state.totalSamples;
  const clamped = Math.min(Math.max(position, 0), state.totalSamples);
  return { position: clamped, isOffFile };
};

// One block on: the position moves at this block's rate, then the rate
// eases towards its target and the fade moves on. Running off either end
// of the file, or finishing a stop's fade, ends playback.
const advanceTape = (
  state: TapeState,
  frames: number,
  contextRate: number,
): Advance => {
  const { position, isOffFile } = nextPosition(state, frames, contextRate);
  const gain = nextGain(state, frames, contextRate);
  const seconds = frames / contextRate;
  const rate = smoothRate(state.rate, state.targetRate, seconds);
  const isDone = isOffFile || (state.isStopping && gain === 0);
  const moved = {
    ...state,
    position,
    rate,
    gain,
    isPlaying: !isDone,
  };
  return { state: moved, isDone };
};

export default advanceTape;
