import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";
import createRegion from "./createRegion";

// New detection results: fresh regions, and any cut is dropped.
const replaceRegions = (
  document: TimelineDocument,
  ranges: readonly FrameRange[],
): TimelineDocument => ({
  ...document,
  regions: ranges.map(createRegion),
  cuts: null,
});

export default replaceRegions;
