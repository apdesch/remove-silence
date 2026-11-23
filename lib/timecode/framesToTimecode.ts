import padTwo from "@/lib/padTwo";
import getTimebase from "./getTimebase";
import isDropFrameRate from "./isDropFrameRate";
import isValidFrameRate from "./isValidFrameRate";
import type { FrameRate } from "./isValidFrameRate";
import secondsPerHour from "./secondsPerHour";
import getDroppedPerMinute from "./getDroppedPerMinute";
import hoursPerDay from "./hoursPerDay";

type TimecodeParts = Readonly<{
  hours: number;
  minutes: number;
  seconds: number;
  frames: number;
}>;

type TimecodeOptions = Readonly<{ dropFrame?: boolean }>;

type DropFrameBlocks = Readonly<{
  dropped: number;
  framesPerMinute: number;
  framesPerTenMinutes: number;
}>;

const isWholeNonNegative = (value: number) => {
  return Number.isSafeInteger(value) && value >= 0;
};

const getDropFrameBlockSizes = (timebase: number): DropFrameBlocks => {
  const dropped = getDroppedPerMinute(timebase);
  return {
    dropped,
    framesPerMinute: timebase * 60 - dropped,
    framesPerTenMinutes: timebase * 600 - dropped * 9,
  };
};

const countDroppedBefore = (
  frameCount: number,
  blocks: DropFrameBlocks,
) => {
  const { dropped, framesPerMinute, framesPerTenMinutes } = blocks;
  const tenMinuteBlocks = Math.floor(frameCount / framesPerTenMinutes);
  const remainder = frameCount % framesPerTenMinutes;
  const minutesPastBlock = Math.floor((remainder - dropped) / framesPerMinute);
  const extraMinutes = remainder > dropped ? minutesPastBlock : 0;
  return dropped * (9 * tenMinuteBlocks + extraMinutes);
};

const addDroppedLabels = (frameCount: number, timebase: number) => {
  const blocks = getDropFrameBlockSizes(timebase);
  const framesPerDay = blocks.framesPerTenMinutes * 6 * hoursPerDay;
  const wrappedFrames = frameCount % framesPerDay;
  return wrappedFrames + countDroppedBefore(wrappedFrames, blocks);
};

const splitFrames = (frameCount: number, timebase: number) => {
  const framesPerDay = timebase * secondsPerHour * hoursPerDay;
  const wrappedFrames = frameCount % framesPerDay;
  const totalSeconds = Math.floor(wrappedFrames / timebase);
  return {
    hours: Math.floor(totalSeconds / secondsPerHour),
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60,
    frames: wrappedFrames % timebase,
  };
};

const joinParts = (parts: TimecodeParts, dropFrame: boolean) => {
  const { hours, minutes, seconds, frames } = parts;
  const separator = dropFrame ? ";" : ":";
  const clock = `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}`;
  return `${clock}${separator}${padTwo(frames)}`;
};

const framesToTimecode = (
  frameCount: number,
  rate: FrameRate,
  options: TimecodeOptions = {},
): string | null => {
  const dropFrame = options.dropFrame ?? false;
  if (!isWholeNonNegative(frameCount) || !isValidFrameRate(rate)) return null;
  if (dropFrame && !isDropFrameRate(rate)) return null;
  const timebase = getTimebase(rate);
  if (!dropFrame) return joinParts(splitFrames(frameCount, timebase), false);
  const labelCount = addDroppedLabels(frameCount, timebase);
  return joinParts(splitFrames(labelCount, timebase), true);
};

export type { TimecodeParts };
export default framesToTimecode;
