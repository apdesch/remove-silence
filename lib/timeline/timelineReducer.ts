import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "./createTimelineDocument";
import type { CutAction } from "./edits/editCut";
import type { RegionAction } from "./edits/editRegion";
import type { RemoveClipAction } from "./edits/removeClip";
import type { SplitAction } from "./edits/splitAtFrame";

import editCut from "./edits/editCut";
import editRegion from "./edits/editRegion";
import pruneSplits from "./edits/pruneSplits";
import removeClip from "./edits/removeClip";
import replaceRegions from "./edits/replaceRegions";
import rippleDelete from "./edits/rippleDelete";
import splitAtFrame from "./edits/splitAtFrame";

type TimelineAction =
  | RegionAction
  | RemoveClipAction
  | CutAction
  | SplitAction
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>
  | Readonly<{ type: "rippleDelete" }>;

const applyEdit = (
  document: TimelineDocument,
  action: TimelineAction,
): TimelineDocument => {
  switch (action.type) {
    case "replaceRegions":
      return replaceRegions(document, action.ranges);
    case "rippleDelete":
      return rippleDelete(document);
    case "removeClip":
      return removeClip(document, action);
    case "split":
      return splitAtFrame(document, action);
    case "trimCut":
    case "removeCut":
      return editCut(document, action);
    default:
      return editRegion(document, action);
  }
};

// Every edit to the timeline document as a pure action. Each edit lives in
// ./edits and returns the same document when nothing changes, so undo
// records only real changes; splits an edit made pointless are dropped.
const timelineReducer = (
  document: TimelineDocument,
  action: TimelineAction,
): TimelineDocument => {
  const edited = applyEdit(document, action);
  return edited === document ? document : pruneSplits(edited);
};

export type { TimelineAction };
export default timelineReducer;
