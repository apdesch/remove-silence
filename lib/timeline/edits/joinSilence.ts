import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region, TimelineDocument } from "../createTimelineDocument";

import createUniqueRegion from "./createUniqueRegion";
import mergeRanges from "./mergeRanges";

const byStart = (first: { start: number }, second: { start: number }) => {
  return first.start - second.start;
};

const isTouching = (region: Region, range: FrameRange) => {
  return region.end === range.start || region.start === range.end;
};

// A range on the sound becomes silent: the silences it touches join it
// (the leftmost keeps its id), and it goes into what you added, so a
// slider change keeps it. The caller checks it overlaps no region.
const joinSilence = (
  document: TimelineDocument,
  range: FrameRange,
): TimelineDocument => {
  const touching = document.regions.filter((region) => {
    return isTouching(region, range);
  });
  const others = document.regions.filter((region) => {
    return !touching.includes(region);
  });
  const [first] = touching.toSorted(byStart);
  const ends = [...touching, range];
  const joined = {
    id: first && first.start < range.start
      ? first.id
      : createUniqueRegion(others, range).id,
    start: Math.min(...ends.map((part) => part.start)),
    end: Math.max(...ends.map((part) => part.end)),
  };
  return {
    ...document,
    regions: [...others, joined].toSorted(byStart),
    added: mergeRanges([...document.added, range]),
  };
};

export default joinSilence;
