import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import toFrameRegions from "./toFrameRegions";
import findSilentRuns from "./findSilentRuns";

type DetectionSettings = Readonly<{
  thresholdDb: number;
  minimumSeconds: number;
  preHeadFrames: number;
  postTailFrames: number;
  rate: FrameRate;
  totalFrames: number;
}>;

const detectSilence = (levels: Float32Array, settings: DetectionSettings) => {
  const runs = findSilentRuns(levels, settings);
  return toFrameRegions(runs, settings);
};

export type { DetectionSettings };
export default detectSilence;
