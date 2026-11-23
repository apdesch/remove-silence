import getTimebase from "./getTimebase";
import isDropFrameRate from "./isDropFrameRate";
import isValidFrameRate from "./isValidFrameRate";
import type { FrameRate } from "./isValidFrameRate";
import secondsPerHour from "./secondsPerHour";
import getDroppedPerMinute from "./getDroppedPerMinute";
import hoursPerDay from "./hoursPerDay";
import type { TimecodeParts } from "./framesToTimecode";

type ParsedTimecode = Readonly<{ parts: TimecodeParts; dropFrame: boolean }>;

const timecodePattern = /^(\d{2}):(\d{2}):(\d{2})([:;])(\d{2,3})$/;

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

const parseTimecode = (text: string): ParsedTimecode | null => {
  const match = timecodePattern.exec(text.trim());
  if (!match) return null;
  const [, hours, minutes, seconds, separator, frames] = match;
  return {
    parts: {
      hours: Number(hours),
      minutes: Number(minutes),
      seconds: Number(seconds),
      frames: Number(frames),
    },
    dropFrame: separator === ";",
  };
};

const arePartsInRange = (parts: TimecodeParts, timebase: number) => {
  const { hours, minutes, seconds, frames } = parts;
  const isClockValid = hours < hoursPerDay && minutes < 60 && seconds < 60;
  return isClockValid && frames < timebase;
};

const countLabels = (parts: TimecodeParts, timebase: number) => {
  const { hours, minutes, seconds, frames } = parts;
  const totalSeconds = hours * secondsPerHour + minutes * 60 + seconds;
  return totalSeconds * timebase + frames;
};

const dropFrameToFrames = (
  parts: TimecodeParts,
  rate: FrameRate,
  timebase: number,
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

export default timecodeToFrames;
