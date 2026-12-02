import type { TapeState } from "./handleTapeMessage";

const initialTapeState: TapeState = {
  isPlaying: false,
  isStopping: false,
  position: 0,
  rate: 0,
  targetRate: 0,
  gain: 0,
  totalSamples: 0,
  chunks: new Map(),
  jump: null,
  isMuted: false,
  isTapePitch: false,
  grains: { current: 0, previous: 0, age: 0 },
};

export default initialTapeState;
