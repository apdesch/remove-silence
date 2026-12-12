import type { TimelineDocument } from "../createTimelineDocument";

import joinSilence from "./joinSilence";

type DrawRegionAction = Readonly<{
  type: "drawRegion";
  start: number;
  end: number;
}>;

// A silence drawn by dragging on the sound. It stays on the sound it was
// drawn on, so it can only touch the silences beside it, which it joins.
const drawRegion = (
  document: TimelineDocument,
  action: DrawRegionAction,
): TimelineDocument => {
  const start = Math.max(0, Math.round(action.start));
  const end = Math.min(document.totalFrames, Math.round(action.end));
  if (end <= start) return document;
  const overlaps = document.regions.some((region) => {
    return region.start < end && start < region.end;
  });
  if (overlaps) return document;
  return joinSilence(document, { start, end });
};

export type { DrawRegionAction };
export default drawRegion;
