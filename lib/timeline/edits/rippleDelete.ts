import type { FrameRange } from "@/lib/detect/toFrameRegions";
import computeKeptRanges from "../computeKeptRanges";
import type { TimelineDocument } from "../createTimelineDocument";

const isWholeFile = (cuts: readonly FrameRange[], totalFrames: number) => {
  const [onlyCut] = cuts;
  if (cuts.length !== 1 || !onlyCut) return false;
  return onlyCut.start === 0 && onlyCut.end === totalFrames;
};

// Cuts out every region marked for removal. Nothing happens when already
// cut, when nothing would be left, or when nothing would be removed.
const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const cuts = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = isWholeFile(cuts, document.totalFrames);
  const isCut = document.cuts !== null;
  if (isCut || cuts.length === 0 || removesNothing) return document;
  return { ...document, cuts };
};

export default rippleDelete;
