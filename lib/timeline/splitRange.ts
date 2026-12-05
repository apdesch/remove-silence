import type { FrameRange } from "@/lib/detect/toFrameRegions";

// Cuts a range at each split strictly inside it, into touching pieces.
const splitRange = (
  range: FrameRange,
  splits: readonly number[],
): readonly FrameRange[] => {
  const inside = splits.filter((frame) => {
    return frame > range.start && frame < range.end;
  });
  const sorted = inside.toSorted((first, second) => first - second);
  const edges = [range.start, ...sorted, range.end];
  return edges.slice(1).map((end, index) => {
    return { start: edges[index] ?? range.start, end };
  });
};

export default splitRange;
