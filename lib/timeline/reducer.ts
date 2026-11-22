import type { FrameRange } from "@/lib/detect/frameRegions";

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
  | Readonly<{ type: "deleteRegion"; id: string }>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({ totalFrames, regions: [], cuts: null });

const createRegions = (ranges: readonly FrameRange[]): readonly Region[] =>
  ranges.map(({ start, end }) => ({ id: `region-${start}`, start, end, state: "remove" }));

const hasRegion = (document: TimelineDocument, id: string) => document.regions.some((region) => region.id === id);

const toggleRegionState = (region: Region): Region => ({
  ...region,
  state: region.state === "remove" ? "keep" : "remove",
});

const timelineReducer = (document: TimelineDocument, action: TimelineAction): TimelineDocument => {
  if (action.type === "replaceRegions") return { ...document, regions: createRegions(action.ranges), cuts: null };
  if (document.cuts !== null || !hasRegion(document, action.id)) return document;
  if (action.type === "toggleKeep") {
    return {
      ...document,
      regions: document.regions.map((region) => (region.id === action.id ? toggleRegionState(region) : region)),
    };
  }
  return { ...document, regions: document.regions.filter((region) => region.id !== action.id) };
};

export type { TimelineDocument };
export { createTimelineDocument, timelineReducer };
