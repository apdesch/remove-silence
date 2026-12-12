import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineDocument } from "../createTimelineDocument";

import createRegion from "./createRegion";
import mergeRanges from "./mergeRanges";

// Fresh detection, with the regions you added or marked silent joined in
// where they overlap.
const replaceRegions = (
  document: TimelineDocument,
  ranges: readonly FrameRange[],
): TimelineDocument => ({
  ...document,
  regions: mergeRanges([...ranges, ...document.added]).map(createRegion),
});

export default replaceRegions;
