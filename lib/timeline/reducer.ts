import type { FrameRange } from "@/lib/detect/frameRegions";
import computeKeptRanges from "./keptRanges";
import trimRegion, { type RegionEdge } from "./trim";

type RegionState = "remove" | "keep";
type Region = Readonly<{ id: string; start: number; end: number; state: RegionState }>;
type TimelineDocument = Readonly<{
  totalFrames: number;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
}>;
type TimelineAction =
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>
  | Readonly<{ type: "toggleKeep"; id: string }>
  | Readonly<{ type: "deleteRegion"; id: string }>
  | Readonly<{ type: "trimRegion"; id: string; edge: RegionEdge; frame: number }>
  | Readonly<{ type: "rippleDelete" }>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({ totalFrames, regions: [], cuts: null });

const createRegions = (ranges: readonly FrameRange[]): readonly Region[] =>
  ranges.map(({ start, end }) => ({ id: `region-${start}`, start, end, state: "remove" }));

const hasRegion = (document: TimelineDocument, id: string) => document.regions.some((region) => region.id === id);

const toggleRegionState = (region: Region): Region => ({
  ...region,
  state: region.state === "remove" ? "keep" : "remove",
});

const toggleKeep = (document: TimelineDocument, id: string): TimelineDocument => ({
  ...document,
  regions: document.regions.map((region) => (region.id === id ? toggleRegionState(region) : region)),
});

const deleteRegion = (document: TimelineDocument, id: string): TimelineDocument => ({
  ...document,
  regions: document.regions.filter((region) => region.id !== id),
});

const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const cuts = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = cuts.length === 1 && cuts[0]?.start === 0 && cuts[0]?.end === document.totalFrames;
  if (document.cuts !== null || cuts.length === 0 || removesNothing) return document;
  return { ...document, cuts };
};

const timelineReducer = (document: TimelineDocument, action: TimelineAction): TimelineDocument => {
  if (action.type === "replaceRegions") return { ...document, regions: createRegions(action.ranges), cuts: null };
  if (action.type === "rippleDelete") return rippleDelete(document);
  if (document.cuts !== null || !hasRegion(document, action.id)) return document;
  if (action.type === "toggleKeep") return toggleKeep(document, action.id);
  if (action.type === "deleteRegion") return deleteRegion(document, action.id);
  const regions = trimRegion(document.regions, action.id, action.edge, action.frame, document.totalFrames);
  return regions === document.regions ? document : { ...document, regions };
};

export type { Region, TimelineDocument };
export { createTimelineDocument, timelineReducer };
