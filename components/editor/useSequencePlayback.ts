import { useState, type RefObject } from "react";
import usePlaybackJumps from "@/components/player/usePlaybackJumps";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import buildSequence, {
  type Sequence,
  type SequenceMode,
} from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import findPlayedRanges, {
  type PlayedRanges,
} from "@/lib/timeline/findPlayedRanges";

type SequencePlayback = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
  totalFrames: number;
  rate: FrameRate;
};
type SequenceState = {
  sequence: Sequence;
  sequenceMode: SequenceMode;
  setSequenceMode: (mode: SequenceMode) => void;
  jumps: PlayedRanges;
};

const useSequencePlayback = (playback: SequencePlayback): SequenceState => {
  const { regions, cuts, totalFrames } = playback;
  const [sequenceMode, setSequenceMode] = useState<SequenceMode>("ripple");
  const { settings } = usePlaybackSettings();
  const jumps = findPlayedRanges({
    cuts,
    sequenceMode,
    isSkipping: settings.skipSilences,
    regions,
    totalFrames,
  });
  usePlaybackJumps({ ...playback, jumps, isLooping: settings.loop });
  return {
    sequence: buildSequence(cuts, totalFrames, sequenceMode),
    sequenceMode,
    setSequenceMode,
    jumps,
  };
};

export default useSequencePlayback;
