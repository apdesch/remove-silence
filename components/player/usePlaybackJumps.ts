import { useEffect } from "react";

import type { RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Players } from "./standby/useTwoPlayers";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import findPlaybackJump from "@/lib/timeline/findPlaybackJump";
import findPlayStart from "@/lib/timeline/findPlayStart";

import useStandby from "./standby/useStandby";
import useAnimationLoop from "./useAnimationLoop";

type MediaRef = RefObject<HTMLMediaElement | null>;
type JumpMode = "jump" | "mute";
type Jumps = Readonly<{ ranges: readonly FrameRange[]; mode: JumpMode }>;
type PlaybackJumps = Jumps | null;

type JumpPlayback = Readonly<{
  players: Players;
  isPlaying: boolean;
  jumps: PlaybackJumps;
  rate: FrameRate;
  isLooping: boolean;
}>;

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

const useNativeLoop = (mediaRef: MediaRef, isLooping: boolean) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (media) media.loop = isLooping;
  }, [mediaRef, isLooping]);
};

type SkipCheck = (media: HTMLMediaElement, frame: number) => boolean;

const createCheck = (playback: JumpPlayback, isInHand: SkipCheck) => {
  const { jumps, rate, isLooping } = playback;
  const { mediaRef } = playback.players;
  return (isFirst: boolean) => {
    const media = mediaRef.current;
    if (!media || !jumps) return;
    const frame = frameAtSeconds(media.currentTime, rate);
    if (isInHand(media, frame)) return;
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

const usePlaybackJumps = (playback: JumpPlayback) => {
  const { isPlaying, jumps, isLooping } = playback;
  const { mediaRef } = playback.players;
  useNativeLoop(mediaRef, isLooping);
  const check = createCheck(playback, useStandby(playback));
  const isActive = isPlaying && jumps !== null;
  useAnimationLoop(isActive, check);
  useHiddenTabCheck(mediaRef, isActive, () => check(false));
  useUnmuteWhenDone(mediaRef, isPlaying && jumps?.mode === "mute");
};

export default usePlaybackJumps;
