import type { TimelineDocument } from "./createTimelineDocument";

import leavesNothing from "./leavesNothing";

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
