import type { Region, TimelineDocument } from "../createTimelineDocument";
import type { RegionEdge } from "../trimRegion";

import trimRegion from "../trimRegion";

type TrimAction = Readonly<{
  type: "trimRegion";
  id: string;
  edge: RegionEdge;
  frame: number;
}>;

type RegionAction = Readonly<{ type: "deleteRegion"; id: string }> | TrimAction;

const mapRegions = (
  document: TimelineDocument,
  regions: readonly Region[],
): TimelineDocument => {
  if (regions === document.regions) return document;
  return { ...document, regions };
};

const applyRegionAction = (
  regions: readonly Region[],
  action: RegionAction,
  totalFrames: number,
) => {
  const isOther = (region: Region) => region.id !== action.id;
  if (action.type === "deleteRegion") return regions.filter(isOther);
  return trimRegion(regions, action, totalFrames);
};

// Your added ranges follow the region: gone with it, or cut to its new
// edges after a trim, so a slider change never brings back what you undid.
const followAdded = (
  document: TimelineDocument,
  before: Region,
  after: Region | undefined,
) => {
  return document.added.flatMap((range) => {
    const isInside = range.start < before.end && range.end > before.start;
    if (!isInside) return [range];
    if (!after) return [];
    const start = Math.max(range.start, after.start);
    const end = Math.min(range.end, after.end);
    return end > start ? [{ start, end }] : [];
  });
};

const editRegion = (
  document: TimelineDocument,
  action: RegionAction,
): TimelineDocument => {
  const { regions, totalFrames } = document;
  const before = regions.find((region) => region.id === action.id);
  if (!before) return document;
  const edited = mapRegions(
    document,
    applyRegionAction(regions, action, totalFrames),
  );
  if (edited === document) return document;
  const after = edited.regions.find((region) => region.id === action.id);
  return { ...edited, added: followAdded(document, before, after) };
};

export type { RegionAction };
export default editRegion;
