import type { FrameRange } from "@/lib/detect/frameRegions";
import computeKeptRanges from "./keptRanges";
import trimRegion, { type RegionEdge } from "./trim";

type RegionState = "remove" | "keep";
type Region = Readonly<{
  id: string;
  start: number;
  end: number;
  state: RegionState;
}>;
type TimelineDocument = Readonly<{
  totalFrames: number;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
}>;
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
type TimelineAction =
  | RegionAction
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>
  | Readonly<{ type: "rippleDelete" }>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({
  totalFrames,
  regions: [],
  cuts: null
});

const createRegion = ({ start, end }: FrameRange): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: "remove"
});

const hasRegion = (document: TimelineDocument, id: string) => {
  return document.regions.some((region) => region.id === id);
};

const toggleRegionState = (region: Region): Region => ({
  ...region,
  state: region.state === "remove" ? "keep" : "remove"
});

const toggleKeep = (
  document: TimelineDocument,
  id: string
): TimelineDocument => ({
  ...document,
  regions: document.regions.map((region) => {
    return region.id === id ? toggleRegionState(region) : region;
  })
});

const deleteRegion = (
  document: TimelineDocument,
  id: string
): TimelineDocument => ({
  ...document,
  regions: document.regions.filter((region) => region.id !== id)
});

const replaceRegions = (
  document: TimelineDocument,
  ranges: readonly FrameRange[]
): TimelineDocument => ({
  ...document,
  regions: ranges.map(createRegion),
  cuts: null
});

const isWholeFile = (cuts: readonly FrameRange[], totalFrames: number) => {
  const [onlyCut] = cuts;
  if (cuts.length !== 1 || !onlyCut) return false;
  return onlyCut.start === 0 && onlyCut.end === totalFrames;
};

const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const cuts = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = isWholeFile(cuts, document.totalFrames);
  const isCut = document.cuts !== null;
  if (isCut || cuts.length === 0 || removesNothing) return document;
  return {
    ...document,
    cuts
  };
};

const trim = (document: TimelineDocument, action: TrimAction) => {
  const { id, edge, frame } = action;
  const { regions, totalFrames } = document;
  const trimmed = trimRegion(regions, id, edge, frame, totalFrames);
  if (trimmed === regions) return document;
  return {
    ...document,
    regions: trimmed
  };
};

const editRegion = (document: TimelineDocument, action: RegionAction) => {
  const isLocked = document.cuts !== null;
  if (isLocked || !hasRegion(document, action.id)) return document;
  if (action.type === "toggleKeep") return toggleKeep(document, action.id);
  if (action.type === "deleteRegion") return deleteRegion(document, action.id);
  return trim(document, action);
};

const timelineReducer = (
  document: TimelineDocument,
  action: TimelineAction
): TimelineDocument => {
  switch (action.type) {
    case "replaceRegions":
      return replaceRegions(document, action.ranges);
    case "rippleDelete":
      return rippleDelete(document);
    default:
      return editRegion(document, action);
  }
};

export type { Region, TimelineDocument };
export { createTimelineDocument, timelineReducer };
