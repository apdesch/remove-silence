import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import computeKeptRanges from "../computeKeptRanges";

const isWholeFile = (cuts: readonly FrameRange[], totalFrames: number) => {
  const [onlyCut] = cuts;
  if (cuts.length !== 1 || !onlyCut) return false;
  return onlyCut.start === 0 && onlyCut.end === totalFrames;
};

const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const cuts = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = isWholeFile(cuts, document.totalFrames);
  const isCut = document.cuts !== null;
  if (isCut || cuts.length === 0 || removesNothing) return document;
  return { ...document, cuts };
};

export default rippleDelete;
