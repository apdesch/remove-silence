import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import createRegion from "./createRegion";

const replaceRegions = (
  document: TimelineDocument,
  ranges: readonly FrameRange[],
): TimelineDocument => ({
  ...document,
  regions: ranges.map(createRegion),
  cuts: null,
});

export default replaceRegions;
