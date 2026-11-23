import type { FrameRange } from "@/lib/detect/toFrameRegions";

type RegionState = "remove" | "keep";

type Region = Readonly<{
  id: string;
  start: number;
  end: number;
  state: RegionState;
}>;

type TimelineDocument = Readonly<{
  totalFrames: number;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
}>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({
  totalFrames,
  regions: [],
  cuts: null,
});

export type { Region, TimelineDocument };
export default createTimelineDocument;
