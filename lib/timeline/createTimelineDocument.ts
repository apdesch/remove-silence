import type { FrameRange } from "@/lib/detect/toFrameRegions";

// Every region is a silence to remove; deleting its marker leaves it in.
type Region = Readonly<{
  id: string;
  start: number;
  end: number;
}>;

type TimelineDocument = Readonly<{
  totalFrames: number;
  regions: readonly Region[];
  // Regions you added or marked silent: a slider change keeps them.
  added: readonly FrameRange[];
}>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({
  totalFrames,
  regions: [],
  added: [],
});

export type { Region, TimelineDocument };
export default createTimelineDocument;
