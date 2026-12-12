import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

type PlayedRanges = Readonly<{ ranges: readonly FrameRange[] }> | null;

type PlaybackState = Readonly<{
  cuts: readonly FrameRange[] | null;
  isSkipping: boolean;
  regions: readonly Region[];
  totalFrames: number;
}>;

const findPlayedRanges = (state: PlaybackState): PlayedRanges => {
  const { cuts, isSkipping, regions, totalFrames } = state;
  if (cuts) return { ranges: cuts };
  if (!isSkipping) return null;
  const kept = computeKeptRanges(regions, totalFrames);
  if (kept.length === 0) return null;
  return { ranges: kept };
};

export type { PlayedRanges };
export default findPlayedRanges;
