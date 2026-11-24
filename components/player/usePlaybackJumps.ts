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

// Checked every animation frame while playing, against the media clock.
const usePlaybackJumps = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  jumps: PlaybackJumps,
  rate: FrameRate,
  isLooping: boolean,
) => {
  useNativeLoop(mediaRef, isLooping);
  const toSeconds = (frame: number) => frameMiddleSeconds(frame, rate);
  useAnimationLoop(isPlaying && jumps !== null, (isFirst) => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const frame = readFrame(media, rate);
    const target = findTarget(jumps, frame, isFirst || isLooping);
    if (jumps.mode === "mute") media.muted = target !== null;
    else if (target === "end") media.pause();
    else if (target !== null) media.currentTime = toSeconds(target);
  });
  useUnmuteWhenDone(mediaRef, isPlaying && jumps?.mode === "mute");
};

export default usePlaybackJumps;
