import type { Region, TimelineDocument } from "../createTimelineDocument";
import trimRegion, { type RegionEdge } from "../trimRegion";

type TrimAction = Readonly<{
  type: "trimRegion";
  id: string;
  edge: RegionEdge;
  frame: number;
}>;
type RegionAction =
  | Readonly<{ type: "toggleKeep"; id: string }>
  | Readonly<{ type: "deleteRegion"; id: string }>
  | TrimAction;

const toggleRegionState = (region: Region): Region => ({
  ...region,
  state: region.state === "remove" ? "keep" : "remove",
});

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
  const { id } = action;
  if (action.type === "toggleKeep") {
    return regions.map((region) => {
      return region.id === id ? toggleRegionState(region) : region;
    });
  }
  const isOther = (region: Region) => region.id !== id;
  if (action.type === "deleteRegion") return regions.filter(isOther);
  return trimRegion(regions, id, action.edge, action.frame, totalFrames);
};

// Keep, delete or trim one silence. Locked after a cut, and a no-op for an
// id that isn't there.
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
