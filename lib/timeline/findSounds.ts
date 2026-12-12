import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

const byStart = (first: Region, second: Region) => first.start - second.start;

// The sound between silences: every stretch no region covers.
const findSounds = (
  regions: readonly Region[],
  totalFrames: number,
): readonly FrameRange[] => {
  const sounds: FrameRange[] = [];
  let cursor = 0;
  for (const region of regions.toSorted(byStart)) {
    const { start } = region;
    if (start > cursor) sounds.push({ start: cursor, end: start });
    cursor = Math.max(cursor, region.end);
  }
  if (cursor < totalFrames) sounds.push({ start: cursor, end: totalFrames });
  return sounds;
};

export default findSounds;
