import { useEffect, type RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import findPlaybackJump from "@/lib/timeline/findPlaybackJump";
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

// Checked every animation frame while playing, against the media clock.
const usePlaybackJumps = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  jumps: PlaybackJumps,
  rate: FrameRate,
) => {
  useAnimationLoop(isPlaying && jumps !== null, () => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const jump = findPlaybackJump(jumps.ranges, readFrame(media, rate));
    if (jumps.mode === "mute") media.muted = jump !== null;
    else if (jump === "end") media.pause();
    else if (jump !== null) media.currentTime = frameMiddleSeconds(jump, rate);
  });
  const isMuting = isPlaying && jumps?.mode === "mute";
  useEffect(() => {
    const media = mediaRef.current;
    if (media && !isMuting) media.muted = false;
  }, [mediaRef, isMuting]);
};

export type { PlaybackJumps };
export default usePlaybackJumps;
