import { isValidFrameRate, type FrameRate } from "@/lib/timecode/frameRate";
import type { SilentRun } from "./silentRuns";

type FrameRange = Readonly<{ start: number; end: number }>;
type FrameRegionSettings = Readonly<{
  preHeadFrames: number;
  postTailFrames: number;
  rate: FrameRate;
  totalFrames: number;
}>;

const FLOAT_TOLERANCE = 1e-6;

const isWholeNonNegative = (value: number) => {
  return Number.isSafeInteger(value) && value >= 0;
};

const areSettingsValid = (settings: FrameRegionSettings) => {
  const { preHeadFrames, postTailFrames, rate, totalFrames } = settings;
  return (
    isValidFrameRate(rate) &&
    [preHeadFrames, postTailFrames, totalFrames].every(isWholeNonNegative)
  );
};

const toFrameRegions = (
  runs: readonly SilentRun[],
  settings: FrameRegionSettings,
): readonly FrameRange[] => {
  if (!areSettingsValid(settings)) return [];
  const { preHeadFrames, postTailFrames, rate, totalFrames } = settings;
  const framesPerSecond = rate.numerator / rate.denominator;
  const snapStartUp = (seconds: number) => {
    return Math.max(Math.ceil(seconds * framesPerSecond - FLOAT_TOLERANCE), 0);
  };
  const snapEndDown = (seconds: number) => {
    const frame = Math.floor(seconds * framesPerSecond + FLOAT_TOLERANCE);
    return Math.min(frame, totalFrames);
  };
  return runs
    .map(({ start, end }) => {
      const startFrame = snapStartUp(start);
      const endFrame = snapEndDown(end);
      return {
        start: startFrame > 0 ? startFrame + postTailFrames : 0,
        end: endFrame < totalFrames ? endFrame - preHeadFrames : totalFrames,
      };
    })
    .filter(({ start, end }) => end > start);
};

export type { FrameRange };
export default toFrameRegions;
