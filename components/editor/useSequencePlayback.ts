import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { Players } from "@/components/player/standby/useTwoPlayers";

import buildSequence from "@/lib/timeline/buildSequence";
import findPlayedRanges from "@/lib/timeline/findPlayedRanges";

import usePlaybackJumps from "@/components/player/usePlaybackJumps";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

type SequencePlayback = {
  players: Players;
  isPlaying: boolean;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
  totalFrames: number;
  rate: FrameRate;
};

type SequenceState = {
  sequence: Sequence;
  jumps: PlayedRanges;
};

const useSequencePlayback = (playback: SequencePlayback): SequenceState => {
  const { regions, cuts, totalFrames } = playback;
  const { settings } = usePlaybackSettings();
  const jumps = findPlayedRanges({
    cuts,
    isSkipping: settings.skipSilences,
    regions,
    totalFrames,
  });
  usePlaybackJumps({ ...playback, jumps, isLooping: settings.loop });
  return {
    sequence: buildSequence(cuts, totalFrames),
    jumps,
  };
};

export default useSequencePlayback;
