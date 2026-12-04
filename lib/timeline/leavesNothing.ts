import type { TimelineDocument } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

// Before a cut, the regions marked remove can cover the whole file. After
// one, a clip always remains: the last clip can't be deleted.
const leavesNothing = (document: TimelineDocument) => {
  if (document.cuts !== null) return false;
  const { regions, totalFrames } = document;
  return computeKeptRanges(regions, totalFrames).length === 0;
};

export default leavesNothing;
