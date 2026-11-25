import type { FrameRange } from "@/lib/detect/toFrameRegions";

type BarFrames = Readonly<{
  first: number;
  count: number;
  framesPerBar: number;
}>;

const byStart = (left: FrameRange, right: FrameRange) => {
  return left.start - right.start;
};

// One walk over the silences in order, instead of searching them all for
// every bar.
const findSilentBars = (
  silences: readonly FrameRange[],
  bars: BarFrames,
): Uint8Array => {
  const sorted = silences.toSorted(byStart);
  let next = 0;
  const isSilentAt = (frame: number) => {
    while ((sorted[next]?.end ?? Infinity) <= frame) next += 1;
    return (sorted[next]?.start ?? Infinity) <= frame;
  };
  return Uint8Array.from({ length: bars.count }, (_, column) => {
    return isSilentAt((bars.first + column) * bars.framesPerBar) ? 1 : 0;
  });
};

export default findSilentBars;
