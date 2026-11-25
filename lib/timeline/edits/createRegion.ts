import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "../createTimelineDocument";

const createRegion = ({ start, end }: FrameRange): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: "remove",
});

export default createRegion;
