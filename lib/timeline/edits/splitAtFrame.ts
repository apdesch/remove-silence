import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import isOnRegion from "./isOnRegion";

type SplitAction = Readonly<{ type: "split"; frame: number }>;

const toggleSplit = (document: TimelineDocument, frame: number) => {
  const { splits, regions, totalFrames } = document;
  const others = splits.filter((split) => split !== frame);
  if (others.length < splits.length) return { ...document, splits: others };
  const isEnd = frame <= 0 || frame >= totalFrames;
  if (isEnd || isOnRegion(regions, frame)) return document;
  const sorted = [...splits, frame].toSorted((first, second) => first - second);
  return { ...document, splits: sorted };
};

// After a cut: the kept range under the frame becomes two touching ranges,
// and two ranges that touch in the file at the frame become one again.
const splitCuts = (cuts: readonly FrameRange[], frame: number) => {
  const index = cuts.findIndex((cut) => cut.start < frame && frame < cut.end);
  const cut = cuts[index];
  if (cut) {
    const left = { start: cut.start, end: frame };
    return cuts.toSpliced(index, 1, left, { start: frame, end: cut.end });
  }
  const join = cuts.findIndex((range, at) => {
    return range.end === frame && cuts[at + 1]?.start === frame;
  });
  const [left, right] = [cuts[join], cuts[join + 1]];
  if (!left || !right) return cuts;
  return cuts.toSpliced(join, 2, { start: left.start, end: right.end });
};

// B, the blade: splits the clip at the start of the frame (a source frame),
// or joins the two pieces when a split is already there.
const splitAtFrame = (
  document: TimelineDocument,
  action: SplitAction,
): TimelineDocument => {
  const frame = Math.round(action.frame);
  if (document.cuts === null) return toggleSplit(document, frame);
  const cuts = splitCuts(document.cuts, frame);
  return cuts === document.cuts ? document : { ...document, cuts };
};

export type { SplitAction };
export default splitAtFrame;
