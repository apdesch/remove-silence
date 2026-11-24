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
import findPlayedRanges from "@/lib/timeline/findPlayedRanges";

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
};

// The timeline's sequence (ripple or gaps) and what playback plays: after
// a cut only the clips, before one with Skip silences everything but the
// marked silences, looping when Loop is on.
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
  const { mediaRef, isPlaying, rate } = playback;
  usePlaybackJumps(mediaRef, isPlaying, jumps, rate, settings.loop);
  return {
    sequence: buildSequence(cuts, totalFrames, sequenceMode),
    sequenceMode,
    setSequenceMode,
  };
};

export default useSequencePlayback;
