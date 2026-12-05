import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import computeKeptRanges from "../computeKeptRanges";
import splitRange from "../splitRange";

const isWholeFile = (cuts: readonly FrameRange[], totalFrames: number) => {
  const [onlyCut] = cuts;
  if (cuts.length !== 1 || !onlyCut) return false;
  return onlyCut.start === 0 && onlyCut.end === totalFrames;
};

const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const kept = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = isWholeFile(kept, document.totalFrames);
  const isCut = document.cuts !== null;
  if (isCut || kept.length === 0 || removesNothing) return document;
  // Blade splits carry over as boundaries between kept ranges.
  const cuts = kept.flatMap((range) => splitRange(range, document.splits));
  return { ...document, cuts, splits: [] };
};

export default rippleDelete;
