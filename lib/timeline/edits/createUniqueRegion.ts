import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "../createTimelineDocument";

import createRegion from "./createRegion";

// A region's id comes from where it started, and a trimmed one keeps it,
// so a new region can start where an old id still points: it gets a
// numbered id instead, the same for the same regions every time.
const createUniqueRegion = (
  regions: readonly Region[],
  range: FrameRange,
): Region => {
  const region = createRegion(range);
  const taken = new Set(regions.map((other) => other.id));
  if (!taken.has(region.id)) return region;
  let suffix = 2;
  while (taken.has(`${region.id}-${suffix}`)) suffix += 1;
  return { ...region, id: `${region.id}-${suffix}` };
};

export default createUniqueRegion;
