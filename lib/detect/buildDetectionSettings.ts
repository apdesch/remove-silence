import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { DetectionValues } from "./defaultDetectionValues";
import type { DetectionSettings } from "./detectSilence";

// Sliders work in frames; detection needs the minimum in seconds and the
// file's length in whole frames of the same rate.
const buildDetectionSettings = (
  values: DetectionValues,
  rate: FrameRate,
  durationSeconds: number,
): DetectionSettings => {
  const framesPerSecond = rate.numerator / rate.denominator;
  return {
    thresholdDb: values.thresholdDb,
    minimumSeconds: values.minimumFrames / framesPerSecond,
    preHeadFrames: values.preHeadFrames,
    postTailFrames: values.postTailFrames,
    rate,
    totalFrames: Math.round(durationSeconds * framesPerSecond),
  };
};

export default buildDetectionSettings;
