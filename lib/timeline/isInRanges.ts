import type { FrameRange } from "@/lib/detect/toFrameRegions";

const isInRanges = (ranges: readonly FrameRange[] | null, frame: number) => {
  return (ranges ?? []).some((range) => {
    return frame >= range.start && frame < range.end;
  });
};

export default isInRanges;
