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
  cuts: readonly FrameRange[] | null;
  // Blade splits before a cut, as source frames: each is a clip boundary.
  splits: readonly number[];
}>;

const createTimelineDocument = (totalFrames: number): TimelineDocument => ({
  totalFrames,
  regions: [],
  cuts: null,
  splits: [],
});

export type { Region, TimelineDocument };
export default createTimelineDocument;
