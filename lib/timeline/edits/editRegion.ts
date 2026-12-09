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

const editRegion = (
  document: TimelineDocument,
  action: RegionAction,
): TimelineDocument => {
  const { regions, totalFrames } = document;
  const isLocked = document.cuts !== null;
  const exists = regions.some((region) => region.id === action.id);
  if (isLocked || !exists) return document;
  return mapRegions(document, applyRegionAction(regions, action, totalFrames));
};

export type { RegionAction };
export default editRegion;
