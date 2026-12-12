import { useEffect, useState } from "react";

import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";

import seekRequestEvent from "./seekRequestEvent";

type MediaRef = RefObject<HTMLMediaElement | null>;

const announceSeek = (media: HTMLMediaElement, seconds: number) => {
  media.dispatchEvent(new CustomEvent(seekRequestEvent, { detail: seconds }));
};

type OnStepped = (frame: number) => void;

type Playback = {
  isPlaying: boolean;
  togglePlay: () => void;
  // onStepped gets the frame the step landed on.
  stepFrames: (count: number, onStepped?: OnStepped) => void;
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

// With Loop on, a seek to the very end counts as reaching it and the
// browser jumps to the start, so a drag held past the end flipped between
// the two; the latest position is then the middle of the last frame.
const findEnd = (media: HTMLMediaElement, rate: FrameRate) => {
  if (!media.loop) return media.duration;
  return Math.max(media.duration - frameMiddleSeconds(0, rate), 0);
};

// Before the length is known, duration is NaN; only clamp at the start then.
const clampToMedia = (
  media: HTMLMediaElement,
  seconds: number,
  rate: FrameRate,
) => {
  const end = findEnd(media, rate);
  const limit = Number.isFinite(end) ? end : Infinity;
  return Math.min(Math.max(seconds, 0), limit);
};

const getFrameStepTarget = (
  media: HTMLMediaElement,
  rate: FrameRate,
  count: number,
) => {
  const frame = frameAtSeconds(media.currentTime, rate);
  const target = frameMiddleSeconds(frame + count, rate);
  return clampToMedia(media, target, rate);
};

const createPlaybackCommands = (mediaRef: MediaRef, rate: FrameRate) => {
  const togglePlay = () => {
    if (mediaRef.current) togglePlayback(mediaRef.current);
  };

  const stepFrames = (count: number, onStepped?: OnStepped) => {
    const media = mediaRef.current;
    if (!media) return;
    media.pause();
    const target = getFrameStepTarget(media, rate, count);
    media.currentTime = target;
    announceSeek(media, target);
    onStepped?.(frameAtSeconds(target, rate));
  };

  const seekTo = (seconds: number) => {
    const media = mediaRef.current;
    if (!media) return;
    const target = clampToMedia(media, seconds, rate);
    media.currentTime = target;
    announceSeek(media, target);
  };

  return { togglePlay, stepFrames, seekTo };
};

const usePlayback = (mediaRef: MediaRef, rate: FrameRate): Playback => {
  const isPlaying = useIsPlaying(mediaRef);
  return { isPlaying, ...createPlaybackCommands(mediaRef, rate) };
};

export type { Playback };
export default usePlayback;
