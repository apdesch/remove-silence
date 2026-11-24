import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

const byStart = (first: Region, second: Region) => first.start - second.start;

const findClips = (
  regions: readonly Region[],
  totalFrames: number,
): readonly FrameRange[] => {
  const clips: FrameRange[] = [];
  let cursor = 0;
  for (const region of regions.toSorted(byStart)) {
    if (region.start > cursor) clips.push({ start: cursor, end: region.start });
    cursor = Math.max(cursor, region.end);
  }
  if (cursor < totalFrames) clips.push({ start: cursor, end: totalFrames });
  return clips;
};

export default findClips;
