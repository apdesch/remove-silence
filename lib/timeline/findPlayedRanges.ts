import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { SequenceMode } from "./buildSequence";
import type { Region } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

type PlayedRanges = Readonly<{
  ranges: readonly FrameRange[];
  mode: "jump" | "mute";
}> | null;

type PlaybackState = Readonly<{
  cuts: readonly FrameRange[] | null;
  sequenceMode: SequenceMode;
  isSkipping: boolean;
  regions: readonly Region[];
  totalFrames: number;
}>;

const findPlayedRanges = (state: PlaybackState): PlayedRanges => {
  const { cuts, sequenceMode, isSkipping, regions, totalFrames } = state;
  const cutMode = sequenceMode === "gaps" ? "mute" : "jump";
  if (cuts) return { ranges: cuts, mode: cutMode };
  if (!isSkipping) return null;
  const kept = computeKeptRanges(regions, totalFrames);
  if (kept.length === 0) return null;
  return { ranges: kept, mode: "jump" };
};

export type { PlayedRanges };
export default findPlayedRanges;
