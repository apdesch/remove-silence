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

// Play is handled before the media moves: starting from the end or from
// removed material would otherwise play a few frames, then stop or jump.
const useStartInRange = (
  mediaRef: MediaRef,
  jumps: PlaybackJumps,
  rate: FrameRate,
) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || jumps?.mode !== "jump") return;
    const handlePlay = () => {
      const start = findPlayStart(jumps.ranges, readFrame(media, rate));
      if (start !== null) media.currentTime = frameMiddleSeconds(start, rate);
    };
    media.addEventListener("play", handlePlay);
    return () => media.removeEventListener("play", handlePlay);
  }, [mediaRef, jumps, rate]);
};

const useUnmuteWhenDone = (mediaRef: MediaRef, isMuting: boolean) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (media && !isMuting) media.muted = false;
  }, [mediaRef, isMuting]);
};

// Checked every animation frame while playing, against the media clock.
const usePlaybackJumps = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  jumps: PlaybackJumps,
  rate: FrameRate,
) => {
  useStartInRange(mediaRef, jumps, rate);
  useAnimationLoop(isPlaying && jumps !== null, () => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const jump = findPlaybackJump(jumps.ranges, readFrame(media, rate));
    if (jumps.mode === "mute") media.muted = jump !== null;
    else if (jump === "end") media.pause();
    else if (jump !== null) media.currentTime = frameMiddleSeconds(jump, rate);
  });
  useUnmuteWhenDone(mediaRef, isPlaying && jumps?.mode === "mute");
};

export type { PlaybackJumps };
export default usePlaybackJumps;
