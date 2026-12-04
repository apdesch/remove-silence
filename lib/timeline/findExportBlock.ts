import type { TimelineDocument } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

// Before a cut, the regions marked remove can cover the whole file. After
// one, a clip always remains: the last clip can't be deleted.
const leavesNothing = (document: TimelineDocument) => {
  if (document.cuts !== null) return false;
  const { regions, totalFrames } = document;
  return computeKeptRanges(regions, totalFrames).length === 0;
};

type ExportBlock = "nothing-removed" | "nothing-left";

// Why exporting would be pointless, or null when it's worth it. Before a
// cut, an export removes the regions marked remove: with none it would
// hand back the original unchanged, and with all of it nothing is left.
const findExportBlock = (document: TimelineDocument): ExportBlock | null => {
  if (document.cuts !== null) return null;
  const isRemoving = document.regions.some((region) => {
    return region.state === "remove";
  });
  if (!isRemoving) return "nothing-removed";
  return leavesNothing(document) ? "nothing-left" : null;
};

export type { ExportBlock };
export default findExportBlock;
