import type { FrameRange } from "@/lib/detect/frameRegions";
import type { Region } from "./reducer";

const byStart = (first: Region, second: Region) => first.start - second.start;

const computeKeptRanges = (
  regions: readonly Region[],
  totalFrames: number
): readonly FrameRange[] => {
  const removed = regions
    .filter((region) => region.state === "remove")
    .toSorted(byStart);
  const edges = removed.flatMap(({ start, end }) => [start, end]);
  const boundaries = [0, ...edges, totalFrames];
  return boundaries
    .flatMap((boundary, index) => {
      if (index % 2 !== 0) return [];
      return [{
        start: boundary,
        end: boundaries[index + 1] ?? boundary
      }];
    })
    .filter(({ start, end }) => end > start);
};

export default computeKeptRanges;
