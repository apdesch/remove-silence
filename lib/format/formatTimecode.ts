import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodePlaceholder from "./timecodePlaceholder";

const formatTimecode = (
  frameCount?: number | null,
  rate?: FrameRate | null,
  options: { dropFrame?: boolean } = {},
) => {
  if (frameCount == null || rate == null) return timecodePlaceholder;
  return framesToTimecode(frameCount, rate, options) ?? timecodePlaceholder;
};

export default formatTimecode;
