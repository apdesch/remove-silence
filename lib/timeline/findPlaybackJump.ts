import type { FrameRange } from "@/lib/detect/toFrameRegions";

type PlaybackJump = number | "end" | null;

// While playing only the given ranges: null inside one, the next range's
// start when between them, or "end" after the last.
const findPlaybackJump = (
  ranges: readonly FrameRange[],
  frame: number,
): PlaybackJump => {
  const isInside = ranges.some((range) => {
    return frame >= range.start && frame < range.end;
  });
  if (isInside) return null;
  const next = ranges.find((range) => range.start > frame);
  return next ? next.start : "end";
};

export default findPlaybackJump;
