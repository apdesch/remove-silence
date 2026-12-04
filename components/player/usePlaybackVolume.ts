import { useEffect } from "react";

import type { RefObject } from "react";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

// Playback only: exports never hear the volume or mute. iPhone Safari
// ignores volume on a media element, so there mute is all that works.
const usePlaybackVolume = (
  mediaRef: RefObject<HTMLMediaElement | null>,
  isMuted: boolean,
) => {
  const { volume } = usePlaybackSettings().settings;
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    media.volume = volume;
    media.muted = isMuted;
  }, [mediaRef, volume, isMuted]);
};

export default usePlaybackVolume;
