import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "./createTimelineDocument";
import type { AddRegionAction } from "./edits/addRegion";
import type { BladeAction } from "./edits/bladeAtFrame";
import type { DrawRegionAction } from "./edits/drawRegion";
import type { RegionAction } from "./edits/editRegion";
import type { MarkSilentAction } from "./edits/markSilent";
import type { SplitAction } from "./edits/splitAtFrame";
import type { TrimSoundAction } from "./edits/trimSound";

import addRegion from "./edits/addRegion";
import bladeAtFrame from "./edits/bladeAtFrame";
import drawRegion from "./edits/drawRegion";
import editRegion from "./edits/editRegion";
import markSilent from "./edits/markSilent";
import replaceRegions from "./edits/replaceRegions";
import splitAtFrame from "./edits/splitAtFrame";
import trimSound from "./edits/trimSound";

type TimelineAction =
  | RegionAction
  | AddRegionAction
  | BladeAction
  | DrawRegionAction
  | MarkSilentAction
  | SplitAction
  | TrimSoundAction
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>;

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
    case "markSilent":
      return markSilent(document, action);
    case "addRegion":
      return addRegion(document, action);
    case "drawRegion":
      return drawRegion(document, action);
    case "blade":
      return bladeAtFrame(document, action);
    case "split":
      return splitAtFrame(document, action);
    case "trimSound":
      return trimSound(document, action);
    default:
      return editRegion(document, action);
  }
};

export type { TimelineAction };
export default timelineReducer;
