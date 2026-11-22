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

const isWholeNonNegative = (value: number) => Number.isSafeInteger(value) && value >= 0;

const areSettingsValid = ({ preHeadFrames, postTailFrames, rate, totalFrames }: FrameRegionSettings) =>
  isValidFrameRate(rate) && [preHeadFrames, postTailFrames, totalFrames].every(isWholeNonNegative);

const toFrameRegions = (runs: readonly SilentRun[], settings: FrameRegionSettings): readonly FrameRange[] => {
  if (!areSettingsValid(settings)) return [];
  const { preHeadFrames, postTailFrames, rate, totalFrames } = settings;
  const framesPerSecond = rate.numerator / rate.denominator;
  return runs
    .map(({ start, end }) => {
      const startFrame = Math.max(Math.ceil(start * framesPerSecond - FLOAT_TOLERANCE), 0);
      const endFrame = Math.min(Math.floor(end * framesPerSecond + FLOAT_TOLERANCE), totalFrames);
      return {
        start: startFrame > 0 ? startFrame + postTailFrames : 0,
        end: endFrame < totalFrames ? endFrame - preHeadFrames : totalFrames,
      };
    })
    .filter(({ start, end }) => end > start);
};

export type { FrameRange };
export default toFrameRegions;
