import type {
  ReversePlayback,
} from "@/components/player/tape/useReversePlayback";
import type { Playback } from "@/components/player/usePlayback";
import nextShuttleRate from "@/lib/tape/nextShuttleRate";
import type { RefObject } from "react";

type MediaRef = RefObject<HTMLMediaElement | null>;
type ShuttleSetup = Readonly<{
  mediaRef: MediaRef;
  playback: Playback;
  reversePlayback: ReversePlayback;
  isTapePitch?: boolean;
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

const forwardRate = (mediaRef: MediaRef, wasReversing: boolean) => {
  const media = mediaRef.current;
  if (!media || media.paused || wasReversing) return 1;
  return nextShuttleRate(media.playbackRate, "forward");
};

const resetRate = (mediaRef: MediaRef) => {
  const media = mediaRef.current;
  if (media) media.playbackRate = 1;
};

// J reverses on the tape and speeds it up; L stops the tape and plays
// forward, speeding up while already forward; K and Space stop and go
// back to 1×.
const createShuttle = (setup: ShuttleSetup) => {
  const { mediaRef, playback, reversePlayback } = setup;
  const { reverse, stopReverse } = reversePlayback;
  return {
    reverse,
    forward: () => void stopReverse().then((wasReversing) => {
      const rate = forwardRate(mediaRef, wasReversing);
      playForwardAt(mediaRef, rate, setup.isTapePitch ?? false);
    }),
    stop: () => {
      mediaRef.current?.pause();
      resetRate(mediaRef);
      void stopReverse();
    },
    playPause: () => void stopReverse().then((wasReversing) => {
      resetRate(mediaRef);
      if (!wasReversing) playback.togglePlay();
    }),
  };
};

export default createShuttle;
