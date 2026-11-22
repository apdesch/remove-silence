import padTwo from "@/lib/padTwo";
import { getTimebase, isValidFrameRate, type FrameRate } from "./frameRate";

type TimecodeParts = Readonly<{ hours: number; minutes: number; seconds: number; frames: number }>;

const SECONDS_PER_HOUR = 3600;
const HOURS_PER_DAY = 24;
const timecodePattern = /^(\d{2}):(\d{2}):(\d{2}):(\d{2,3})$/;

const isWholeNonNegative = (value: number) => Number.isSafeInteger(value) && value >= 0;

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

const joinParts = ({ hours, minutes, seconds, frames }: TimecodeParts) =>
  `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}:${padTwo(frames)}`;

const parseParts = (text: string): TimecodeParts | null => {
  const match = timecodePattern.exec(text.trim());
  if (!match) return null;
  const [hours, minutes, seconds, frames] = match.slice(1).map(Number) as [number, number, number, number];
  return { hours, minutes, seconds, frames };
};

const arePartsInRange = ({ hours, minutes, seconds, frames }: TimecodeParts, timebase: number) =>
  hours < HOURS_PER_DAY && minutes < 60 && seconds < 60 && frames < timebase;

const framesToTimecode = (frameCount: number, rate: FrameRate): string | null => {
  if (!isWholeNonNegative(frameCount) || !isValidFrameRate(rate)) return null;
  return joinParts(splitFrames(frameCount, getTimebase(rate)));
};

const timecodeToFrames = (text: string, rate: FrameRate): number | null => {
  if (!isValidFrameRate(rate)) return null;
  const parts = parseParts(text);
  const timebase = getTimebase(rate);
  if (!parts || !arePartsInRange(parts, timebase)) return null;
  const totalSeconds = parts.hours * SECONDS_PER_HOUR + parts.minutes * 60 + parts.seconds;
  return totalSeconds * timebase + parts.frames;
};

export { framesToTimecode, timecodeToFrames };
