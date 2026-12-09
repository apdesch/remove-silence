import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type Cut = Readonly<{ end: number; target: number }>;

const startOfFrame = (frame: number, rate: FrameRate) => {
  return (frame * rate.denominator) / rate.numerator;
};

// The skip ahead of this frame, in seconds: where the clip being played
// ends, and where the next one starts. None between clips (too late to
// prepare one), after the last, or where two clips touch.
const findNextCut = (
  ranges: readonly FrameRange[],
  frame: number,
  rate: FrameRate,
): Cut | null => {
  const index = ranges.findIndex((range) => {
    return frame >= range.start && frame < range.end;
  });
  const clip = ranges[index];
  const next = ranges[index + 1];
  if (!clip || !next || next.start === clip.end) return null;
  return {
    end: startOfFrame(clip.end, rate),
    target: startOfFrame(next.start, rate),
  };
};

export type { Cut };
export default findNextCut;
