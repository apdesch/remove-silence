import type { TapeState } from "./handleTapeMessage";

import freshGrains from "./freshGrains";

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
  grains: freshGrains(0, 0),
  chase: null,
  scrubLevel: 0,
  end: null,
};

export default initialTapeState;
