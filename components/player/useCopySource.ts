import { useEffect } from "react";

import type { RefObject } from "react";

type MediaRef = RefObject<HTMLVideoElement | null>;

// Swapping the source reloads the element and resets it to 0, so the time
// and play state are read first and put back once the copy has loaded.
// Done on the element itself: the src prop stays the original, so React
// never swaps back on its own.
const swapSource = (mediaRef: MediaRef, url: string) => {
  const media = mediaRef.current;
  if (!media) return;
  const time = media.currentTime;
  const wasPlaying = !media.paused;
  const restore = () => {
    media.currentTime = time;
    // A hidden player is often paused again at once for the next skip,
    // which cancels this play: that's expected, not an error.
    if (wasPlaying) media.play().catch(() => undefined);
  };
  media.addEventListener("loadedmetadata", restore, { once: true });
  media.src = url;
  return () => media.removeEventListener("loadedmetadata", restore);
};

// Plays the playback copy in place of the original once it's made.
const useCopySource = (mediaRef: MediaRef, copyUrl: string | null) => {
  useEffect(() => {
    if (!copyUrl) return;
    return swapSource(mediaRef, copyUrl);
  }, [mediaRef, copyUrl]);
};

export default useCopySource;
