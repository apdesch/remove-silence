import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region, TimelineDocument } from "../createTimelineDocument";

import findClips from "../findClips";
import createRegion from "./createRegion";

type RemoveClipAction = Readonly<{
  type: "removeClip";
  start: number;
  end: number;
}>;

const byStart = (first: { start: number }, second: { start: number }) => {
  return first.start - second.start;
};

const isTouchingRemoval = (region: Region, range: FrameRange) => {
  const touches = region.end === range.start || region.start === range.end;
  return touches && region.state === "remove";
};

// Silences marked remove on either side join the removed clip, so three
// regions in a row become one, as trimming an edge into a neighbor does.
// The leftmost keeps its id; a neighbor marked keep stays its own region.
const mergeRemoval = (
  range: FrameRange,
  touching: readonly Region[],
): Region => {
  const parts = [...touching, createRegion(range)].toSorted(byStart);
  const [first] = parts;
  return {
    id: first?.id ?? createRegion(range).id,
    start: Math.min(...parts.map((part) => part.start)),
    end: Math.max(...parts.map((part) => part.end)),
    state: "remove",
  };
};

const isExactClip = (document: TimelineDocument, range: FrameRange) => {
  const { regions, totalFrames, splits } = document;
  const clips = findClips(regions, totalFrames, splits);
  return clips.some((clip) => {
    return clip.start === range.start && clip.end === range.end;
  });
};

// Marks a whole clip for removal. Only an exact clip (the full gap between
// regions) is accepted, so the new region can only touch its neighbors.
const removeClip = (
  document: TimelineDocument,
  action: RemoveClipAction,
): TimelineDocument => {
  if (document.cuts !== null) return document;
  if (!isExactClip(document, action)) return document;
  const touching = document.regions.filter((region) => {
    return isTouchingRemoval(region, action);
  });
  const others = document.regions.filter((region) => {
    return !touching.includes(region);
  });
  const merged = mergeRemoval(action, touching);
  return { ...document, regions: [...others, merged].toSorted(byStart) };
};

export type { RemoveClipAction };
export default removeClip;
