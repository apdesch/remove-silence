import type { FrameRange } from "@/lib/detect/toFrameRegions";

type ColumnFrames = Readonly<{
  first: number;
  count: number;
  framesPerColumn: number;
}>;

const byStart = (left: FrameRange, right: FrameRange) => {
  return left.start - right.start;
};

// One walk over the silences in order, instead of searching them all for
// every column.
const findSilentColumns = (
  silences: readonly FrameRange[],
  columns: ColumnFrames,
): Uint8Array => {
  const sorted = silences.toSorted(byStart);
  let next = 0;
  const isSilentAt = (frame: number) => {
    while ((sorted[next]?.end ?? Infinity) <= frame) next += 1;
    return (sorted[next]?.start ?? Infinity) <= frame;
  };
  const { first, count, framesPerColumn } = columns;
  return Uint8Array.from({ length: count }, (_, column) => {
    return isSilentAt((first + column) * framesPerColumn) ? 1 : 0;
  });
};

export default findSilentColumns;
