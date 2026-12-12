import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region, TimelineDocument } from "../createTimelineDocument";

import findSounds from "../findSounds";
import createRegion from "./createRegion";
import mergeRanges from "./mergeRanges";

type MarkSilentAction = Readonly<{
  type: "markSilent";
  start: number;
  end: number;
}>;

const byStart = (first: { start: number }, second: { start: number }) => {
  return first.start - second.start;
};

const isTouchingSound = (region: Region, range: FrameRange) => {
  return region.end === range.start || region.start === range.end;
};

// Silences on either side join the marked sound, so three regions in a
// row become one, as trimming an edge into a neighbor does. The leftmost
// keeps its id.
const mergeMarked = (
  range: FrameRange,
  touching: readonly Region[],
): Region => {
  const parts = [...touching, createRegion(range)].toSorted(byStart);
  const [first] = parts;
  return {
    id: first?.id ?? createRegion(range).id,
    start: Math.min(...parts.map((part) => part.start)),
    end: Math.max(...parts.map((part) => part.end)),
  };
};

const isExactSound = (document: TimelineDocument, range: FrameRange) => {
  const sounds = findSounds(document.regions, document.totalFrames);
  return sounds.some((sound) => {
    return sound.start === range.start && sound.end === range.end;
  });
};

// Mark as silent: a whole sound between silences becomes a region, joined
// to the silences beside it. Only an exact sound is accepted, so the new
// region can only touch its neighbors. It's yours: a slider change keeps it.
const markSilent = (
  document: TimelineDocument,
  action: MarkSilentAction,
): TimelineDocument => {
  if (!isExactSound(document, action)) return document;
  const touching = document.regions.filter((region) => {
    return isTouchingSound(region, action);
  });
  const others = document.regions.filter((region) => {
    return !touching.includes(region);
  });
  const merged = mergeMarked(action, touching);
  const range = { start: action.start, end: action.end };
  return {
    ...document,
    regions: [...others, merged].toSorted(byStart),
    added: mergeRanges([...document.added, range]),
  };
};

export type { MarkSilentAction };
export default markSilent;
