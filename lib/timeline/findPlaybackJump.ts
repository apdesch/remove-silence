import type { FrameRange } from "@/lib/detect/toFrameRegions";

type PlaybackJump = number | "end" | null;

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
