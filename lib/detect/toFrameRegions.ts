import isValidFrameRate from "@/lib/timecode/isValidFrameRate";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { SilentRun } from "./findSilentRuns";

type FrameRange = Readonly<{ start: number; end: number }>;
type FrameRegionSettings = Readonly<{
  preHeadFrames: number;
  postTailFrames: number;
  rate: FrameRate;
  totalFrames: number;
}>;

const floatTolerance = 1e-6;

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

const toFrames = (seconds: number, rate: FrameRate) => {
  return (seconds * rate.numerator) / rate.denominator;
};

const snapStartUp = (seconds: number, rate: FrameRate) => {
  return Math.max(Math.ceil(toFrames(seconds, rate) - floatTolerance), 0);
};

const snapEndDown = (seconds: number, settings: FrameRegionSettings) => {
  const frame = Math.floor(toFrames(seconds, settings.rate) + floatTolerance);
  return Math.min(frame, settings.totalFrames);
};

const toFrameRange = (run: SilentRun, settings: FrameRegionSettings) => {
  const { preHeadFrames, postTailFrames, totalFrames } = settings;
  const startFrame = snapStartUp(run.start, settings.rate);
  const endFrame = snapEndDown(run.end, settings);
  return {
    start: startFrame > 0 ? startFrame + postTailFrames : 0,
    end: endFrame < totalFrames ? endFrame - preHeadFrames : totalFrames,
  };
};

const hasLength = (range: FrameRange) => range.end > range.start;

const toFrameRegions = (
  runs: readonly SilentRun[],
  settings: FrameRegionSettings,
): readonly FrameRange[] => {
  if (!areSettingsValid(settings)) return [];
  return runs.map((run) => toFrameRange(run, settings)).filter(hasLength);
};

export type { FrameRange };
export default toFrameRegions;
