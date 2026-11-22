import padTwo from "@/lib/padTwo";
import { getTimebase, isDropFrameRate, isValidFrameRate, type FrameRate } from "./frameRate";

type TimecodeParts = Readonly<{ hours: number; minutes: number; seconds: number; frames: number }>;
type TimecodeOptions = Readonly<{ dropFrame?: boolean }>;
type ParsedTimecode = Readonly<{ parts: TimecodeParts; dropFrame: boolean }>;

const SECONDS_PER_HOUR = 3600;
const HOURS_PER_DAY = 24;
const timecodePattern = /^(\d{2}):(\d{2}):(\d{2})([:;])(\d{2,3})$/;

const isWholeNonNegative = (value: number) => Number.isSafeInteger(value) && value >= 0;

const getDroppedPerMinute = (timebase: number) => timebase / 15;

const getDropFrameBlockSizes = (timebase: number) => {
  const dropped = getDroppedPerMinute(timebase);
  return { dropped, framesPerMinute: timebase * 60 - dropped, framesPerTenMinutes: timebase * 600 - dropped * 9 };
};

const addDroppedLabels = (frameCount: number, timebase: number) => {
  const { dropped, framesPerMinute, framesPerTenMinutes } = getDropFrameBlockSizes(timebase);
  const wrappedFrames = frameCount % (framesPerTenMinutes * 6 * HOURS_PER_DAY);
  const tenMinuteBlocks = Math.floor(wrappedFrames / framesPerTenMinutes);
  const remainder = wrappedFrames % framesPerTenMinutes;
  const extraMinutes = remainder > dropped ? Math.floor((remainder - dropped) / framesPerMinute) : 0;
  return wrappedFrames + dropped * 9 * tenMinuteBlocks + dropped * extraMinutes;
};

const countDroppedLabels = ({ hours, minutes }: TimecodeParts, timebase: number) => {
  const totalMinutes = hours * 60 + minutes;
  return getDroppedPerMinute(timebase) * (totalMinutes - Math.floor(totalMinutes / 10));
};

const isDroppedLabel = ({ minutes, seconds, frames }: TimecodeParts, timebase: number) =>
  seconds === 0 && minutes % 10 !== 0 && frames < getDroppedPerMinute(timebase);

const splitFrames = (frameCount: number, timebase: number): TimecodeParts => {
  const wrappedFrames = frameCount % (timebase * SECONDS_PER_HOUR * HOURS_PER_DAY);
  const totalSeconds = Math.floor(wrappedFrames / timebase);
  return {
    hours: Math.floor(totalSeconds / SECONDS_PER_HOUR),
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60,
    frames: wrappedFrames % timebase,
  };
};

const joinParts = ({ hours, minutes, seconds, frames }: TimecodeParts, dropFrame: boolean) =>
  `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}${dropFrame ? ";" : ":"}${padTwo(frames)}`;

const parseTimecode = (text: string): ParsedTimecode | null => {
  const match = timecodePattern.exec(text.trim());
  if (!match) return null;
  const [, hours, minutes, seconds, separator, frames] = match;
  return {
    parts: { hours: Number(hours), minutes: Number(minutes), seconds: Number(seconds), frames: Number(frames) },
    dropFrame: separator === ";",
  };
};

const arePartsInRange = ({ hours, minutes, seconds, frames }: TimecodeParts, timebase: number) =>
  hours < HOURS_PER_DAY && minutes < 60 && seconds < 60 && frames < timebase;

const framesToTimecode = (frameCount: number, rate: FrameRate, options: TimecodeOptions = {}): string | null => {
  const dropFrame = options.dropFrame ?? false;
  if (!isWholeNonNegative(frameCount) || !isValidFrameRate(rate)) return null;
  if (dropFrame && !isDropFrameRate(rate)) return null;
  const timebase = getTimebase(rate);
  const labelCount = dropFrame ? addDroppedLabels(frameCount, timebase) : frameCount;
  return joinParts(splitFrames(labelCount, timebase), dropFrame);
};

const timecodeToFrames = (text: string, rate: FrameRate): number | null => {
  if (!isValidFrameRate(rate)) return null;
  const parsed = parseTimecode(text);
  const timebase = getTimebase(rate);
  if (!parsed || !arePartsInRange(parsed.parts, timebase)) return null;
  const { parts, dropFrame } = parsed;
  if (dropFrame && (!isDropFrameRate(rate) || isDroppedLabel(parts, timebase))) return null;
  const labelCount = (parts.hours * SECONDS_PER_HOUR + parts.minutes * 60 + parts.seconds) * timebase + parts.frames;
  return dropFrame ? labelCount - countDroppedLabels(parts, timebase) : labelCount;
};

export { framesToTimecode, timecodeToFrames };
