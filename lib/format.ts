import padTwo from "@/lib/padTwo";
import type { FrameRate } from "@/lib/timecode/frameRate";
import { framesToTimecode } from "@/lib/timecode/smpte";

const TIMECODE_PLACEHOLDER = "--:--:--:--";
const EMPTY_VALUE = "—";

const isFiniteNumber = (value: unknown): value is number => {
  return typeof value === "number" && Number.isFinite(value);
};

const formatTimecode = (
  frameCount?: number | null,
  rate?: FrameRate | null,
  options: { dropFrame?: boolean } = {},
) => {
  if (frameCount == null || rate == null) return TIMECODE_PLACEHOLDER;
  return framesToTimecode(frameCount, rate, options) ?? TIMECODE_PLACEHOLDER;
};

const formatDuration = (seconds?: number | null) => {
  if (!isFiniteNumber(seconds) || seconds < 0) return EMPTY_VALUE;
  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const remainingSeconds = padTwo(totalSeconds % 60);
  if (hours > 0) return `${hours}:${padTwo(minutes)}:${remainingSeconds}`;
  return `${minutes}:${remainingSeconds}`;
};

const formatDecibels = (decibels?: number | null) => {
  if (!isFiniteNumber(decibels)) return EMPTY_VALUE;
  const rounded = Math.round(decibels * 10) / 10 || 0;
  return `${rounded.toFixed(1)} dB`;
};

export {
  EMPTY_VALUE,
  TIMECODE_PLACEHOLDER,
  formatDecibels,
  formatDuration,
  formatTimecode,
};
