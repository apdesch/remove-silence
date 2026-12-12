import type { TimelineDocument } from "./createTimelineDocument";

import buildSequence from "./buildSequence";
import computeKeptRanges from "./computeKeptRanges";

// Every export removes the silences: the kept ranges back to back. A file
// with none to remove, or nothing left, exports whole (the Export menu
// blocks both, findExportBlock).
const buildExportSequence = (document: TimelineDocument) => {
  const { regions, totalFrames } = document;
  const kept = computeKeptRanges(regions, totalFrames);
  const [only] = kept;
  const isWhole = kept.length === 1 && only?.start === 0
    && only.end === totalFrames;
  if (kept.length === 0 || isWhole) return buildSequence(null, totalFrames);
  return buildSequence(kept, totalFrames);
};

export default buildExportSequence;
