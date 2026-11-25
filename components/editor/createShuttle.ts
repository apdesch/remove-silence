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
}>;

// Forward speeds stay on the media element; past 1× the pitch isn't kept,
// so it sounds like fast tape, as in NLEs.
const playForwardAt = (mediaRef: MediaRef, rate: number) => {
  const media = mediaRef.current;
  if (!media) return;
  media.preservesPitch = rate === 1;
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
      playForwardAt(mediaRef, forwardRate(mediaRef, wasReversing));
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
