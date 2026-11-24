import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "./createTimelineDocument";
import editCut, { type CutAction } from "./edits/editCut";
import editRegion, { type RegionAction } from "./edits/editRegion";
import removeClip, { type RemoveClipAction } from "./edits/removeClip";
import replaceRegions from "./edits/replaceRegions";
import rippleDelete from "./edits/rippleDelete";

type TimelineAction =
  | RegionAction
  | RemoveClipAction
  | CutAction
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>
  | Readonly<{ type: "rippleDelete" }>;

// Every edit to the timeline document as a pure action. Each edit lives in
// ./edits and returns the same document when nothing changes, so undo
// records only real changes.
const timelineReducer = (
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
    case "trimCut":
    case "removeCut":
      return editCut(document, action);
    default:
      return editRegion(document, action);
  }
};

export type { TimelineAction };
export default timelineReducer;
