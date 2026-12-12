import type { TimelineDocument } from "../createTimelineDocument";

import createUniqueRegion from "./createUniqueRegion";

type SplitAction = Readonly<{ type: "split"; frame: number }>;

// Two regions that touch at the frame become one again.
const joinAt = (document: TimelineDocument, frame: number) => {
  const { regions } = document;
  const left = regions.find((region) => region.end === frame);
  const right = regions.find((region) => region.start === frame);
  if (!left || !right) return document;
  const joined = { ...left, end: right.end };
  const others = regions.filter((region) => {
    return region !== left && region !== right;
  });
  const sorted = [...others, joined].toSorted((first, second) => {
    return first.start - second.start;
  });
  return { ...document, regions: sorted };
};

// B, the blade: splits the region under the playhead in two at the start
// of the frame, or joins the halves when a split is already there.
const splitAtFrame = (
  document: TimelineDocument,
  action: SplitAction,
): TimelineDocument => {
  const frame = Math.round(action.frame);
  const index = document.regions.findIndex((region) => {
    return region.start < frame && frame < region.end;
  });
  const region = document.regions[index];
  if (!region) return joinAt(document, frame);
  const left = { ...region, end: frame };
  const right = createUniqueRegion(document.regions, {
    start: frame,
    end: region.end,
  });
  const regions = document.regions.toSpliced(index, 1, left, right);
  return { ...document, regions };
};

export type { SplitAction };
export default splitAtFrame;
