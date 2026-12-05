import type { TimelineDocument } from "../createTimelineDocument";

import isOnRegion from "./isOnRegion";

// Drops splits an edit covered or put on a region's edge (deleting a piece,
// trimming a silence over one, re-detecting), so every split left still
// splits a clip.
const pruneSplits = (document: TimelineDocument): TimelineDocument => {
  const { splits, regions, totalFrames } = document;
  const kept = splits.filter((frame) => {
    return frame > 0 && frame < totalFrames && !isOnRegion(regions, frame);
  });
  if (kept.length === splits.length) return document;
  return { ...document, splits: kept };
};

export default pruneSplits;
