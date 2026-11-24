import type { FrameRange } from "@/lib/detect/toFrameRegions";

type ReverseJump = number | "start" | null;

// The forward rule mirrored for playing backwards: inside a played range
// nothing happens (its end counts, its start doesn't, since playback moves
// down from the end); in removed material it jumps to the end of the range
// before, or reports the start when none is left.
const findReverseJump = (
  ranges: readonly FrameRange[],
  frame: number,
): ReverseJump => {
  const isInside = ranges.some((range) => {
    return frame > range.start && frame <= range.end;
  });
  if (isInside) return null;
  const previous = ranges.findLast((range) => range.end <= frame);
  return previous ? previous.end : "start";
};

export default findReverseJump;
