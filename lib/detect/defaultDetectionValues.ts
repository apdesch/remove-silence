type DetectionField =
  | "thresholdDb"
  | "preHeadFrames"
  | "postTailFrames"
  | "minimumFrames";

type DetectionValues = {
  thresholdDb: number;
  preHeadFrames: number;
  postTailFrames: number;
  minimumFrames: number;
};

const defaultDetectionValues: DetectionValues = {
  thresholdDb: -40,
  preHeadFrames: 3,
  postTailFrames: 5,
  minimumFrames: 12,
};

export type { DetectionField, DetectionValues };
export default defaultDetectionValues;
