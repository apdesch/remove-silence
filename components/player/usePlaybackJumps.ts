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

// Where to go from this frame: the first check after Play decides where
// playback starts (from the end it starts again at the first range), the
// rest skip what isn't played. One check, so nothing can pause first.
const findTarget = (jumps: Jumps, frame: number, isStart: boolean) => {
  if (isStart) return findPlayStart(jumps.ranges, frame);
  return findPlaybackJump(jumps.ranges, frame);
};

// Checked every animation frame while playing, against the media clock.
const usePlaybackJumps = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  jumps: PlaybackJumps,
  rate: FrameRate,
) => {
  const toSeconds = (frame: number) => frameMiddleSeconds(frame, rate);
  useAnimationLoop(isPlaying && jumps !== null, (isFirst) => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const target = findTarget(jumps, readFrame(media, rate), isFirst);
    if (jumps.mode === "mute") media.muted = target !== null;
    else if (target === "end") media.pause();
    else if (target !== null) media.currentTime = toSeconds(target);
  });
  useUnmuteWhenDone(mediaRef, isPlaying && jumps?.mode === "mute");
};

export default usePlaybackJumps;
