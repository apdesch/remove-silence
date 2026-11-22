import type { FrameRange } from "@/lib/detect/frameRegions";
import type { Region } from "./reducer";

const computeKeptRanges = (regions: readonly Region[], totalFrames: number): readonly FrameRange[] => {
  const removed = regions.filter((region) => region.state === "remove").toSorted((first, second) => first.start - second.start);
  const boundaries = [0, ...removed.flatMap(({ start, end }) => [start, end]), totalFrames];
  return boundaries
    .flatMap((boundary, index) => (index % 2 === 0 ? [{ start: boundary, end: boundaries[index + 1] ?? boundary }] : []))
    .filter(({ start, end }) => end > start);
};

export default computeKeptRanges;
