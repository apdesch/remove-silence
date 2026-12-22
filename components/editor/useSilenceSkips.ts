import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { Players } from "@/components/player/standby/useTwoPlayers";

import findPlayedRanges from "@/lib/timeline/findPlayedRanges";

import usePlaybackJumps from "@/components/player/usePlaybackJumps";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

type SkippedPlayback = {
  players: Players;
  isPlaying: boolean;
  regions: readonly Region[];
  totalFrames: number;
  rate: FrameRate;
};

// What playback plays, from the Skip silences setting, and the jumps and
// loop that follow it.
const useSilenceSkips = (playback: SkippedPlayback): PlayedRanges => {
  const { regions, totalFrames } = playback;
  const { settings } = usePlaybackSettings();
  const jumps = findPlayedRanges({
    isSkipping: settings.skipSilences,
    regions,
    totalFrames,
  });
  usePlaybackJumps({ ...playback, jumps, isLooping: settings.loop });
  return jumps;
};

export default useSilenceSkips;
