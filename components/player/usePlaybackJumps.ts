import { useEffect, type RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import findPlaybackJump from "@/lib/timeline/findPlaybackJump";
import findPlayStart from "@/lib/timeline/findPlayStart";
import useAnimationLoop from "./useAnimationLoop";

type MediaRef = RefObject<HTMLMediaElement | null>;
// Jump plays only the ranges, skipping what's between; mute plays straight
// through (gaps keep their time) and silences what's between.
type JumpMode = "jump" | "mute";
type Jumps = Readonly<{ ranges: readonly FrameRange[]; mode: JumpMode }>;
type PlaybackJumps = Jumps | null;

const readFrame = (media: HTMLMediaElement, rate: FrameRate) => {
  const framesPerSecond = rate.numerator / rate.denominator;
  return Math.floor(media.currentTime * framesPerSecond + 1e-6);
};

const useUnmuteWhenDone = (mediaRef: MediaRef, isMuting: boolean) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (media && !isMuting) media.muted = false;
  }, [mediaRef, isMuting]);
};

// Where to go from this frame. The first check after Play, and every check
// while looping, may start over (from the end, back to the first range);
// the rest stop at the end. One check, so nothing can pause first.
const findTarget = (jumps: Jumps, frame: number, mayStartOver: boolean) => {
  if (mayStartOver) return findPlayStart(jumps.ranges, frame);
  return findPlaybackJump(jumps.ranges, frame);
};

// Without ranges to play, the media element loops by itself.
const useNativeLoop = (mediaRef: MediaRef, isLooping: boolean) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (media) media.loop = isLooping;
  }, [mediaRef, isLooping]);
};

// One check against the media clock: mute between ranges, stop at the end,
// or seek to where playback goes next.
const createCheck = (
  mediaRef: MediaRef,
  jumps: PlaybackJumps,
  rate: FrameRate,
  isLooping: boolean,
) => {
  return (isFirst: boolean) => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const frame = readFrame(media, rate);
    const target = findTarget(jumps, frame, isFirst || isLooping);
    const seconds = (to: number) => frameMiddleSeconds(to, rate);
    if (jumps.mode === "mute") media.muted = target !== null;
    else if (target === "end") media.pause();
    else if (target !== null) media.currentTime = seconds(target);
  };
};

// Hidden tabs get no animation frames, but the media still reports its time
// about four times a second, so the check keeps running there.
const useHiddenTabCheck = (
  mediaRef: MediaRef,
  isActive: boolean,
  onCheck: () => void,
) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !isActive) return;
    const handleTime = () => {
      if (document.hidden) onCheck();
    };
    media.addEventListener("timeupdate", handleTime);
    return () => media.removeEventListener("timeupdate", handleTime);
  }, [mediaRef, isActive, onCheck]);
};

// Checked every animation frame while playing (and on time updates in a
// hidden tab), against the media clock.
const usePlaybackJumps = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  jumps: PlaybackJumps,
  rate: FrameRate,
  isLooping: boolean,
) => {
  useNativeLoop(mediaRef, isLooping);
  const check = createCheck(mediaRef, jumps, rate, isLooping);
  const isActive = isPlaying && jumps !== null;
  useAnimationLoop(isActive, check);
  useHiddenTabCheck(mediaRef, isActive, () => check(false));
  useUnmuteWhenDone(mediaRef, isPlaying && jumps?.mode === "mute");
};

export default usePlaybackJumps;
