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

// A silence dragged up to the next one swallows the sound between them:
// the two join on release, and the dragged one keeps its id.
const joinAtMovedEdge = (
  regions: readonly Region[],
  before: Region,
  action: TrimAction,
) => {
  const trimmed = regions.find((region) => region.id === action.id);
  if (!trimmed || trimmed[action.edge] === before[action.edge]) return regions;
  const isEnd = action.edge === "end";
  const other = regions.find((region) => {
    if (region.id === trimmed.id) return false;
    return isEnd ? region.start === trimmed.end : region.end === trimmed.start;
  });
  if (!other) return regions;
  const joined = isEnd
    ? { ...trimmed, end: other.end }
    : { ...trimmed, start: other.start };
  return regions
    .filter((region) => region !== other)
    .map((region) => (region === trimmed ? joined : region));
};

const applyRegionAction = (
  regions: readonly Region[],
  action: RegionAction,
  totalFrames: number,
) => {
  const isOther = (region: Region) => region.id !== action.id;
  if (action.type === "deleteRegion") return regions.filter(isOther);
  const before = regions.find((region) => region.id === action.id);
  const trimmed = trimRegion(regions, action, totalFrames);
  if (!before || trimmed === regions) return trimmed;
  return joinAtMovedEdge(trimmed, before, action);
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
