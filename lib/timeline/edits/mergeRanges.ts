import type { FrameRange } from "@/lib/detect/toFrameRegions";

// Ranges that overlap or touch become one, in order.
const mergeRanges = (ranges: readonly FrameRange[]): FrameRange[] => {
  const sorted = ranges.toSorted((first, second) => first.start - second.start);
  return sorted.reduce<FrameRange[]>((merged, range) => {
    const last = merged.at(-1);
    if (!last || range.start > last.end) return [...merged, range];
    const joined = { ...last, end: Math.max(last.end, range.end) };
    return [...merged.slice(0, -1), joined];
  }, []);
};

export default mergeRanges;
