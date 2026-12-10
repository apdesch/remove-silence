import { useState } from "react";

import type { RefObject } from "react";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { Playback } from "@/components/player/usePlayback";

import useReversePlayback from "@/components/player/tape/useReversePlayback";
import useScrubAudio from "@/components/player/tape/useScrubAudio";
import withTapeStops from "@/components/player/tape/withTapeStops";
import usePlaybackSpeed from "@/components/player/usePlaybackSpeed";
import usePlaybackVolume from "@/components/player/usePlaybackVolume";

type WorkspacePlaybackSetup = Readonly<{
  mediaRef: RefObject<HTMLVideoElement | null>;
  media: UploadedMedia;
  rate: FrameRate;
  playback: Playback;
  jumps: PlayedRanges;
}>;

type TapeSetup = Readonly<{
  mediaRef: RefObject<HTMLVideoElement | null>;
  media: UploadedMedia;
  rate: FrameRate;
  jumps: PlayedRanges;
  isMuted: boolean;
}>;

// Reverse (J) and scrub audio both play through the tape; scrubbing stops a
// reverse first.
const useTapeAudio = ({ mediaRef, media, rate, jumps, isMuted }: TapeSetup) => {
  const mediaId = media.id;
  const hasVideo = media.info.video !== null;
  const reversePlayback = useReversePlayback({
    mediaRef,
    mediaId,
    rate,
    hasVideo,
    jumps,
    isMuted,
  });
  const { stopReverse } = reversePlayback;
  const scrubAudio = useScrubAudio({
    mediaRef,
    mediaId,
    rate,
    hasVideo,
    stopReverse,
    isMuted,
  });
  return { reversePlayback, scrubAudio };
};

// Everything that makes sound or moves the playhead beyond the media
// element: speed, mute and volume, reverse and scrub audio. Seeks and frame
// steps stop a reverse first (withTapeStops).
const useWorkspacePlayback = (setup: WorkspacePlaybackSetup) => {
  const { mediaRef, playback } = setup;
  const [isMuted, setIsMuted] = useState(false);
  usePlaybackSpeed(mediaRef);
  usePlaybackVolume(mediaRef, isMuted);
  const tape = useTapeAudio({ ...setup, isMuted });
  const { stopReverse } = tape.reversePlayback;
  const { step } = tape.scrubAudio;
  return {
    ...tape,
    isMuted,
    toggleMute: () => setIsMuted((wasMuted) => !wasMuted),
    steeredPlayback: withTapeStops(playback, stopReverse, step),
  };
};

export default useWorkspacePlayback;
