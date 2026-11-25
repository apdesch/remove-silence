import type { FrameRange } from "@/lib/detect/toFrameRegions";

const byStart = (first: FrameRange, second: FrameRange) => {
  return first.start - second.start;
};

// Sorted, without empty ranges, and with touching or overlapping ranges
// merged, so the cut filter's pieces always alternate kept and removed.
const tidyKeptRanges = (ranges: readonly FrameRange[]) => {
  const sorted = ranges
    .filter((range) => range.end > range.start)
    .toSorted(byStart);
  const tidy: FrameRange[] = [];
  for (const range of sorted) {
    const last = tidy.at(-1);
    const touches = last !== undefined && range.start <= last.end;
    const end = Math.max(last?.end ?? 0, range.end);
    if (!touches) tidy.push(range);
    else tidy[tidy.length - 1] = { ...last, end };
  }
  return tidy;
};

export default tidyKeptRanges;
