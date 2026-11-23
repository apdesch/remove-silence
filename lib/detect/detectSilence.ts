import type { FrameRate } from "@/lib/timecode/frameRate";
import toFrameRegions from "./frameRegions";
import findSilentRuns from "./silentRuns";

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
