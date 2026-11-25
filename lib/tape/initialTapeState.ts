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
};

export default initialTapeState;
