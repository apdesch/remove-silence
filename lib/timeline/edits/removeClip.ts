import type { TimelineDocument } from "../createTimelineDocument";
import findClips from "../findClips";
import createRegion from "./createRegion";

type RemoveClipAction = Readonly<{
  type: "removeClip";
  start: number;
  end: number;
}>;

const byStart = (first: { start: number }, second: { start: number }) => {
  return first.start - second.start;
};

// Marks a whole clip for removal. Only an exact clip (the full gap between
// regions) is accepted, so the new region can touch its neighbours but
// never cover them.
const removeClip = (
  document: TimelineDocument,
  action: RemoveClipAction,
): TimelineDocument => {
  if (document.cuts !== null) return document;
  const clips = findClips(document.regions, document.totalFrames);
  const isClip = clips.some((clip) => {
    return clip.start === action.start && clip.end === action.end;
  });
  if (!isClip) return document;
  const region = createRegion({ start: action.start, end: action.end });
  const regions = [...document.regions, region].toSorted(byStart);
  return { ...document, regions };
};

export type { RemoveClipAction };
export default removeClip;
