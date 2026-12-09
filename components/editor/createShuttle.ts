import type { RefObject } from "react";
import type {
  ReversePlayback,
} from "@/components/player/tape/useReversePlayback";
import type { Playback } from "@/components/player/usePlayback";

import nextShuttleRate from "@/lib/tape/nextShuttleRate";

type MediaRef = RefObject<HTMLMediaElement | null>;

type ShuttleSetup = Readonly<{
  mediaRef: MediaRef;
  playback: Playback;
  reversePlayback: ReversePlayback;
  isTapePitch?: boolean;
  speed?: number;
}>;

// Forward speeds stay on the media element, which keeps the pitch like a
// video player; with Tape-style pitch it sounds like fast tape instead.
const playForwardAt = (
  mediaRef: MediaRef,
  rate: number,
  isTapePitch: boolean,
) => {
  const media = mediaRef.current;
  if (!media) return;
  media.preservesPitch = !isTapePitch || rate === 1;
  media.playbackRate = rate;
  void media.play().catch(() => null);
};

const forwardRate = (
  mediaRef: MediaRef,
  wasReversing: boolean,
  speed: number,
) => {
  const media = mediaRef.current;
  if (!media || media.paused || wasReversing) return speed;
  return nextShuttleRate(media.playbackRate, "forward", speed);
};

// Shift+J and Shift+L: half speed either way, at normal pitch, for
// finding the exact frame a word starts on.
const createSlowShuttle = (setup: ShuttleSetup) => {
  const { mediaRef, reversePlayback } = setup;
  return {
    slowReverse: reversePlayback.slowReverse,
    slowForward: () => void reversePlayback.stopReverse().then(() => {
      playForwardAt(mediaRef, 0.5, false);
    }),
  };
};

// J reverses on the tape and speeds it up; L stops the tape and plays
// forward, speeding up while already forward; K and Space stop. Pausing
// puts the media back on the chosen speed (usePlaybackSpeed).
const createShuttle = (setup: ShuttleSetup) => {
  const { mediaRef, playback, reversePlayback } = setup;
  const { reverse, stopReverse } = reversePlayback;
  const speed = setup.speed ?? 1;
  return {
    ...createSlowShuttle(setup),
    reverse,
    forward: () => void stopReverse().then((wasReversing) => {
      const rate = forwardRate(mediaRef, wasReversing, speed);
      playForwardAt(mediaRef, rate, setup.isTapePitch ?? false);
    }),
    stop: () => {
      mediaRef.current?.pause();
      void stopReverse();
    },
    playPause: () => void stopReverse().then((wasReversing) => {
      if (!wasReversing) playback.togglePlay();
    }),
  };
};

export default createShuttle;
