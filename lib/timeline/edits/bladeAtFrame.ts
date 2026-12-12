import type { TimelineDocument } from "../createTimelineDocument";

import addRegion from "./addRegion";
import splitAtFrame from "./splitAtFrame";

type BladeAction = Readonly<{ type: "blade"; frame: number; frames: number }>;

// On a silence (or a split in one), B splits it or joins the halves;
// anywhere else it adds a silent region there.
const bladeAtFrame = (
  document: TimelineDocument,
  action: BladeAction,
): TimelineDocument => {
  const frame = Math.round(action.frame);
  const isOnSilence = document.regions.some((region) => {
    return region.start <= frame && frame < region.end;
  });
  if (isOnSilence) return splitAtFrame(document, { type: "split", frame });
  return addRegion(document, { ...action, type: "addRegion", frame });
};

export type { BladeAction };
export default bladeAtFrame;
