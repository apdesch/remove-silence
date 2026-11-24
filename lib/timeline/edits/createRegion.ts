import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "../createTimelineDocument";

// A detected silence as a region marked for removal; its id is its start.
const createRegion = ({ start, end }: FrameRange): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: "remove",
});

export default createRegion;
