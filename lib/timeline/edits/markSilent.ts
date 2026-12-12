import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import findSounds from "../findSounds";
import joinSilence from "./joinSilence";

type MarkSilentAction = Readonly<{
  type: "markSilent";
  start: number;
  end: number;
}>;

const isExactSound = (document: TimelineDocument, range: FrameRange) => {
  const sounds = findSounds(document.regions, document.totalFrames);
  return sounds.some((sound) => {
    return sound.start === range.start && sound.end === range.end;
  });
};

// Mark as silent: a whole sound between silences becomes a region, joined
// to the silences beside it. Only an exact sound is accepted, so the new
// region can only touch its neighbors. It's yours: a slider change keeps it.
const markSilent = (
  document: TimelineDocument,
  action: MarkSilentAction,
): TimelineDocument => {
  if (!isExactSound(document, action)) return document;
  return joinSilence(document, { start: action.start, end: action.end });
};

export type { MarkSilentAction };
export default markSilent;
