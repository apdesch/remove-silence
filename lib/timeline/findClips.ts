import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

import splitRange from "./splitRange";

const byStart = (first: Region, second: Region) => first.start - second.start;

// A clip is the audio between regions, cut again at each blade split.
const findClips = (
  regions: readonly Region[],
  totalFrames: number,
  splits: readonly number[] = [],
): readonly FrameRange[] => {
  const clips: FrameRange[] = [];
  let cursor = 0;
  for (const region of regions.toSorted(byStart)) {
    if (region.start > cursor) clips.push({ start: cursor, end: region.start });
    cursor = Math.max(cursor, region.end);
  }
  if (cursor < totalFrames) clips.push({ start: cursor, end: totalFrames });
  return clips.flatMap((clip) => splitRange(clip, splits));
};

export default findClips;
