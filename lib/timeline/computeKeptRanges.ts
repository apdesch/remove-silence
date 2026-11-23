import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

const byStart = (first: Region, second: Region) => first.start - second.start;

const range = (start: number, end: number): FrameRange => {
  return { start, end };
};

const computeKeptRanges = (
  regions: readonly Region[],
  totalFrames: number,
): readonly FrameRange[] => {
  const removed = regions
    .filter((region) => region.state === "remove")
    .toSorted(byStart);
  const kept: FrameRange[] = [];
  let cursor = 0;
  for (const region of removed) {
    if (region.start > cursor) kept.push(range(cursor, region.start));
    cursor = Math.max(cursor, region.end);
  }
  if (totalFrames > cursor) kept.push(range(cursor, totalFrames));
  return kept;
};

export default computeKeptRanges;
