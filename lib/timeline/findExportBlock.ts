import type { TimelineDocument } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

type ExportBlock = "nothing-removed" | "nothing-left";

// Why exporting would be pointless, or null when it's worth it: with no
// regions it would hand back the original unchanged, and with regions over
// all of it nothing is left.
const findExportBlock = (document: TimelineDocument): ExportBlock | null => {
  const { regions, totalFrames } = document;
  if (regions.length === 0) return "nothing-removed";
  const kept = computeKeptRanges(regions, totalFrames);
  return kept.length === 0 ? "nothing-left" : null;
};

export type { ExportBlock };
export default findExportBlock;
