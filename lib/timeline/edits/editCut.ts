import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";
import type { RegionEdge } from "../trimRegion";

import trimCut from "../trimCut";

// After a cut, clips are addressed by their place in the cut list, and
// frames are file frames.
type CutAction =
  | Readonly<{
      type: "trimCut";
      index: number;
      edge: RegionEdge;
      frame: number;
    }>
  | Readonly<{ type: "removeCut"; index: number }>;

// A cut always keeps at least one clip: an empty sequence has no length.
const removeCut = (cuts: readonly FrameRange[], removed: number) => {
  if (cuts.length === 1) return cuts;
  return cuts.filter((_cut, index) => index !== removed);
};

const applyCutAction = (
  cuts: readonly FrameRange[],
  action: CutAction,
  totalFrames: number,
) => {
  if (action.type === "removeCut") return removeCut(cuts, action.index);
  return trimCut(cuts, action, totalFrames);
};

const editCut = (
  document: TimelineDocument,
  action: CutAction,
): TimelineDocument => {
  const { cuts, totalFrames } = document;
  if (!cuts || !cuts[action.index]) return document;
  const edited = applyCutAction(cuts, action, totalFrames);
  if (edited === cuts) return document;
  return { ...document, cuts: edited };
};

export type { CutAction };
export default editCut;
