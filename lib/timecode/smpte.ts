import padTwo from "@/lib/padTwo";
import {
  getTimebase,
  isDropFrameRate,
  isValidFrameRate,
  type FrameRate
} from "./frameRate";

type TimecodeParts = Readonly<{
  hours: number;
  minutes: number;
  seconds: number;
  frames: number;
}>;
type TimecodeOptions = Readonly<{ dropFrame?: boolean }>;
type ParsedTimecode = Readonly<{ parts: TimecodeParts; dropFrame: boolean }>;
type DropFrameBlocks = ReturnType<typeof getDropFrameBlockSizes>;

const SECONDS_PER_HOUR = 3600;
const HOURS_PER_DAY = 24;
const timecodePattern = /^(\d{2}):(\d{2}):(\d{2})([:;])(\d{2,3})$/;

const isWholeNonNegative = (value: number) => {
  return Number.isSafeInteger(value) && value >= 0;
};

const getDroppedPerMinute = (timebase: number) => timebase / 15;

const getDropFrameBlockSizes = (timebase: number) => {
  const dropped = getDroppedPerMinute(timebase);
  return {
    dropped,
    framesPerMinute: timebase * 60 - dropped,
    framesPerTenMinutes: timebase * 600 - dropped * 9
  };
};

const countDroppedBefore = (
  frameCount: number,
  blocks: DropFrameBlocks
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
  const framesPerDay = blocks.framesPerTenMinutes * 6 * HOURS_PER_DAY;
  const wrappedFrames = frameCount % framesPerDay;
  return wrappedFrames + countDroppedBefore(wrappedFrames, blocks);
};

const countDroppedLabels = (parts: TimecodeParts, timebase: number) => {
  const totalMinutes = parts.hours * 60 + parts.minutes;
  const minutesWithDrops = totalMinutes - Math.floor(totalMinutes / 10);
  return getDroppedPerMinute(timebase) * minutesWithDrops;
};

const isDroppedLabel = (parts: TimecodeParts, timebase: number) => {
  const { minutes, seconds, frames } = parts;
  const isMinuteStart = seconds === 0 && minutes % 10 !== 0;
  return isMinuteStart && frames < getDroppedPerMinute(timebase);
};

const splitFrames = (frameCount: number, timebase: number) => {
  const framesPerDay = timebase * SECONDS_PER_HOUR * HOURS_PER_DAY;
  const wrappedFrames = frameCount % framesPerDay;
  const totalSeconds = Math.floor(wrappedFrames / timebase);
  return {
    hours: Math.floor(totalSeconds / SECONDS_PER_HOUR),
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60,
    frames: wrappedFrames % timebase
  };
};

const joinParts = (parts: TimecodeParts, dropFrame: boolean) => {
  const { hours, minutes, seconds, frames } = parts;
  const separator = dropFrame ? ";" : ":";
  const clock = `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}`;
  return `${clock}${separator}${padTwo(frames)}`;
};

const parseTimecode = (text: string): ParsedTimecode | null => {
  const match = timecodePattern.exec(text.trim());
  if (!match) return null;
  const [, hours, minutes, seconds, separator, frames] = match;
  return {
    parts: {
      hours: Number(hours),
      minutes: Number(minutes),
      seconds: Number(seconds),
      frames: Number(frames)
    },
    dropFrame: separator === ";"
  };
};

const arePartsInRange = (parts: TimecodeParts, timebase: number) => {
  const { hours, minutes, seconds, frames } = parts;
  const isClockValid = hours < HOURS_PER_DAY && minutes < 60 && seconds < 60;
  return isClockValid && frames < timebase;
};

const countLabels = (parts: TimecodeParts, timebase: number) => {
  const { hours, minutes, seconds, frames } = parts;
  const totalSeconds = hours * SECONDS_PER_HOUR + minutes * 60 + seconds;
  return totalSeconds * timebase + frames;
};

const framesToTimecode = (
  frameCount: number,
  rate: FrameRate,
  options: TimecodeOptions = {}
): string | null => {
  const dropFrame = options.dropFrame ?? false;
  if (!isWholeNonNegative(frameCount) || !isValidFrameRate(rate)) return null;
  if (dropFrame && !isDropFrameRate(rate)) return null;
  const timebase = getTimebase(rate);
  if (!dropFrame) return joinParts(splitFrames(frameCount, timebase), false);
  const labelCount = addDroppedLabels(frameCount, timebase);
  return joinParts(splitFrames(labelCount, timebase), true);
};

const dropFrameToFrames = (
  parts: TimecodeParts,
  rate: FrameRate,
  timebase: number
) => {
  const isValidDrop =
    isDropFrameRate(rate) && !isDroppedLabel(parts, timebase);
  if (!isValidDrop) return null;
  return countLabels(parts, timebase) - countDroppedLabels(parts, timebase);
};

const timecodeToFrames = (text: string, rate: FrameRate): number | null => {
  if (!isValidFrameRate(rate)) return null;
  const parsed = parseTimecode(text);
  const timebase = getTimebase(rate);
  if (!parsed || !arePartsInRange(parsed.parts, timebase)) return null;
  if (!parsed.dropFrame) return countLabels(parsed.parts, timebase);
  return dropFrameToFrames(parsed.parts, rate, timebase);
};

export { framesToTimecode, timecodeToFrames };
