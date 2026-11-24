import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { SequenceMode } from "./buildSequence";
import computeKeptRanges from "./computeKeptRanges";
import type { Region } from "./createTimelineDocument";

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

// What playback plays: after a cut only the clips (skipped over with
// ripple, muted between with gaps); before one, with Skip silences on,
// everything but the silences marked for removal; otherwise all of it.
const findPlayedRanges = (state: PlaybackState): PlayedRanges => {
  const { cuts, sequenceMode, isSkipping, regions, totalFrames } = state;
  const cutMode = sequenceMode === "gaps" ? "mute" : "jump";
  if (cuts) return { ranges: cuts, mode: cutMode };
  if (!isSkipping) return null;
  return { ranges: computeKeptRanges(regions, totalFrames), mode: "jump" };
};

export default findPlayedRanges;
