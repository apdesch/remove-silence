import { useEffect } from "react";

import type { RefObject } from "react";
import type { TapeClock } from "./createTapeClock";

type MediaRef = RefObject<HTMLMediaElement | null>;

const hasPicture = (media: HTMLMediaElement | null) => {
  return media instanceof HTMLVideoElement && media.videoWidth > 0;
};

// The picture follows the tape by seeking the element to the middle of the
// tape's frame each time the clock moves on. A seek that hasn't landed yet
// means frames are skipped, so the picture keeps up with the sound instead
// of queueing behind it (backward seeks in long-GOP video decode from the
// last keyframe). Audio-only files have no picture to step. Used whenever
// the WebCodecs path isn't (see useReverseVideo).
const useSteppedVideo = (
  mediaRef: MediaRef,
  clock: TapeClock,
  isEnabled: boolean,
) => {
  useEffect(() => {
    if (!isEnabled) return;
    let shown: number | null = null;
    return clock.subscribe(() => {
      const media = mediaRef.current;
      const seconds = clock.read();
      const isBusy = !media || media.seeking || !hasPicture(media);
      if (isBusy || seconds === null || seconds === shown) return;
      shown = seconds;
      media.currentTime = seconds;
    });
  }, [mediaRef, clock, isEnabled]);
};

export default useSteppedVideo;
