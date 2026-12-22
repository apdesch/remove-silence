import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { TimelineView } from "./getTimelineView";

// The part of the file inside the view, or null when none is.
const visibleFrames = (
  totalFrames: number,
  view: TimelineView,
): FrameRange | null => {
  const start = Math.max(0, view.firstFrame);
  const end = Math.min(totalFrames, view.lastFrame);
  return end > start ? { start, end } : null;
};

export default visibleFrames;
