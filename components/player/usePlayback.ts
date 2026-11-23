import { useEffect, useState, type RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type MediaRef = RefObject<HTMLMediaElement | null>;
type Playback = {
  isPlaying: boolean;
  togglePlay: () => void;
  stepFrames: (count: number) => void;
  seekTo: (seconds: number) => void;
};

const useIsPlaying = (mediaRef: MediaRef) => {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    const showPlaying = () => setIsPlaying(true);
    const showPaused = () => setIsPlaying(false);
    media.addEventListener("play", showPlaying);
    media.addEventListener("pause", showPaused);
    return () => {
      media.removeEventListener("play", showPlaying);
      media.removeEventListener("pause", showPaused);
    };
  }, [mediaRef]);

  return isPlaying;
};

const togglePlayback = (media: HTMLMediaElement) => {
  if (!media.paused) return media.pause();
  media.play().catch(() => undefined);
};

// Before the length is known, duration is NaN; only clamp at the start then,
// and the browser applies the position once the metadata arrives.
const clampToMedia = (media: HTMLMediaElement, seconds: number) => {
  const end = Number.isFinite(media.duration) ? media.duration : Infinity;
  return Math.min(Math.max(seconds, 0), end);
};

// Aims at the middle of the target frame, so rounding can't land on its
// neighbour.
const getFrameStepTarget = (
  media: HTMLMediaElement,
  rate: FrameRate,
  count: number,
) => {
  const frameSeconds = rate.denominator / rate.numerator;
  const frame = Math.floor(media.currentTime / frameSeconds + 1e-6);
  const target = (frame + count + 0.5) * frameSeconds;
  return clampToMedia(media, target);
};

const createPlaybackCommands = (mediaRef: MediaRef, rate: FrameRate) => {
  const togglePlay = () => {
    if (mediaRef.current) togglePlayback(mediaRef.current);
  };

  const stepFrames = (count: number) => {
    const media = mediaRef.current;
    if (!media) return;
    media.pause();
    media.currentTime = getFrameStepTarget(media, rate, count);
  };

  const seekTo = (seconds: number) => {
    const media = mediaRef.current;
    if (media) media.currentTime = clampToMedia(media, seconds);
  };

  return { togglePlay, stepFrames, seekTo };
};

const usePlayback = (mediaRef: MediaRef, rate: FrameRate): Playback => {
  const isPlaying = useIsPlaying(mediaRef);
  return { isPlaying, ...createPlaybackCommands(mediaRef, rate) };
};

export type { Playback };
export default usePlayback;
