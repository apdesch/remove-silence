import { useEffect } from "react";

import type { RefObject } from "react";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

// Play and Space always start at the chosen speed: shuttle speeds (J, L)
// last only until playback pauses, then the media goes back to it.
const usePlaybackSpeed = (mediaRef: RefObject<HTMLMediaElement | null>) => {
  const { speed } = usePlaybackSettings().settings;
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    // A new source starts at defaultPlaybackRate, so it keeps the speed.
    const apply = () => {
      media.preservesPitch = true;
      media.defaultPlaybackRate = speed;
      media.playbackRate = speed;
    };
    apply();
    media.addEventListener("pause", apply);
    return () => media.removeEventListener("pause", apply);
  }, [mediaRef, speed]);
};

export default usePlaybackSpeed;
