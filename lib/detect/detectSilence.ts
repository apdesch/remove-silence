import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import defaultWindowSeconds from "./defaultWindowSeconds";
import findSilentRuns from "./findSilentRuns";
import toFrameRegions from "./toFrameRegions";

type DetectionSettings = Readonly<{
  thresholdDb: number;
  minimumSeconds: number;
  preHeadFrames: number;
  postTailFrames: number;
  rate: FrameRate;
  totalFrames: number;
}>;

const floatTolerance = 1e-6;

// A video can run on after its audio ends (#259). Nothing plays there, so
// it's silent at any threshold, up to the last frame.
const fillToEnd = (levels: Float32Array, settings: DetectionSettings) => {
  const seconds = settings.totalFrames / toFramesPerSecond(settings.rate);
  const windows = Math.ceil(seconds / defaultWindowSeconds - floatTolerance);
  if (!Number.isFinite(windows) || windows <= levels.length) return levels;
  const filled = new Float32Array(windows).fill(Number.NEGATIVE_INFINITY);
  filled.set(levels);
  return filled;
};

const detectSilence = (levels: Float32Array, settings: DetectionSettings) => {
  const runs = findSilentRuns(fillToEnd(levels, settings), settings);
  return toFrameRegions(runs, settings);
};

export type { DetectionSettings };
export default detectSilence;
