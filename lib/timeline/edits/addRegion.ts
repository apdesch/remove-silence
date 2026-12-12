import type { TimelineDocument } from "../createTimelineDocument";

import createRegion from "./createRegion";
import mergeRanges from "./mergeRanges";

type AddRegionAction = Readonly<{
  type: "addRegion";
  frame: number;
  frames: number;
}>;

const isInside = (document: TimelineDocument, frame: number) => {
  return document.regions.some((region) => {
    return region.start <= frame && frame < region.end;
  });
};

// Add silent region: a region from the playhead, joined to any region it
// reaches, stopping at the file's end. It's yours, so a slider change
// keeps it.
const addRegion = (
  document: TimelineDocument,
  action: AddRegionAction,
): TimelineDocument => {
  const start = Math.round(action.frame);
  const end = Math.min(start + action.frames, document.totalFrames);
  if (end <= start || isInside(document, start)) return document;
  const range = { start, end };
  const ranges = mergeRanges([...document.regions, range]);
  return {
    ...document,
    regions: ranges.map(createRegion),
    added: mergeRanges([...document.added, range]),
  };
};

export type { AddRegionAction };
export default addRegion;
