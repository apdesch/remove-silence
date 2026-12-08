import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { Tape } from "./createTape";
import type { TapeClock } from "./createTapeClock";

import frameAtSample from "@/lib/tape/frameAtSample";
import nextShuttleRate from "@/lib/tape/nextShuttleRate";
import sampleAtFrameMiddle from "@/lib/tape/sampleAtFrameMiddle";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

import createTapeClock from "./createTapeClock";
import useReverseJumps from "./useReverseJumps";
import useReverseVideo from "./useReverseVideo";
import useTape from "./useTape";

type MediaRef = RefObject<HTMLMediaElement | null>;

type ReverseSetup = Readonly<{
  mediaRef: MediaRef;
  mediaId: string;
  rate: FrameRate;
  hasVideo: boolean;
  jumps: PlayedRanges;
  isMuted: boolean;
}>;

type ReversePlayback = Readonly<{
  reverse: () => void;
  slowReverse: () => void;
  stopReverse: () => Promise<boolean>;
  clock: TapeClock;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}>;

// Pressing Play while the tape runs stops it first, so the two never play
// at once. A play event that arrives after the element was paused again
// (L then J in quick succession on a busy device) is stale: it mustn't stop
// the reverse that J just started. While the tape is still starting, every
// Play in the app has already stopped it, so a play then is the browser
// resuming on its own (WebKit, just after a pause): the element is paused
// again and the reverse goes on.
const useStopOnPlay = (mediaRef: MediaRef, tape: RefObject<Tape | null>) => {
  const handlePlay = useEffectEvent(() => {
    const media = mediaRef.current;
    if (!media || media.paused) return;
    if (tape.current?.isStarting()) return media.pause();
    void stopTape(tape);
  });
  useEffect(() => {
    const media = mediaRef.current;
    media?.addEventListener("play", handlePlay);
    return () => media?.removeEventListener("play", handlePlay);
  }, [mediaRef]);
};

type Handover = Readonly<{
  mediaRef: MediaRef;
  clock: TapeClock;
  rate: FrameRate;
}>;

// Seeks the element to the middle of the tape's frame. The clock holds
// that frame until the seek lands, so the time shown never flashes back to
// where the element was before.
const handBack = (handover: Handover, position: number) => {
  const { mediaRef, clock, rate } = handover;
  const media = mediaRef.current;
  if (!media) return clock.halt();
  clock.run(position, 0);
  media.addEventListener("seeked", clock.halt, { once: true });
  media.currentTime = frameMiddleSeconds(frameAtSample(position, rate), rate);
};

type Shuttle = Readonly<{
  mediaRef: MediaRef;
  tape: RefObject<Tape | null>;
  rate: FrameRate;
}>;

const speedUp = (tape: Tape) => {
  tape.setRate(nextShuttleRate(tape.rate(), "reverse"));
};

// From still or forward, J starts the tape in reverse at the chosen
// playback speed from the frame on screen; pressed again, it speeds up.
const slowSpeed = 0.5;

const shuttleBack = ({ mediaRef, tape, rate }: Shuttle, speed: number) => {
  const media = mediaRef.current;
  const current = tape.current;
  if (!media || !current) return;
  if (current.isPlaying() || current.isStarting()) return speedUp(current);
  media.pause();
  const frame = frameAtSeconds(media.currentTime, rate);
  void current.play(sampleAtFrameMiddle(frame, rate), -speed);
};

// Shift+J: the tape at half speed backward, from still, forward or while
// already reversing at another speed.
const slowBack = ({ mediaRef, tape, rate }: Shuttle) => {
  const media = mediaRef.current;
  const current = tape.current;
  if (!media || !current) return;
  const isRunning = current.isPlaying() || current.isStarting();
  if (isRunning) return current.setRate(-slowSpeed);
  media.pause();
  const frame = frameAtSeconds(media.currentTime, rate);
  void current.play(sampleAtFrameMiddle(frame, rate), -slowSpeed);
};

// What keeps the tape in step with the rest of playback: Play stops it,
// and it skips what forward playback skips.
const useTapeRules = (
  setup: ReverseSetup,
  clock: TapeClock,
  tape: RefObject<Tape | null>,
) => {
  useStopOnPlay(setup.mediaRef, tape);
  useReverseJumps({
    clock,
    tape,
    jumps: setup.jumps,
    rate: setup.rate,
  });
};

// True when the tape was playing (and is now stopped and handed back).
const stopTape = async (tape: RefObject<Tape | null>) => {
  return ((await tape.current?.stop()) ?? null) !== null;
};

// The picture while reversing, on the canvas the stage puts over the video.
const useReversePicture = (setup: ReverseSetup, clock: TapeClock) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useReverseVideo({ ...setup, canvasRef, clock });
  return canvasRef;
};

// The reversing tape, playing at normal pitch unless Tape-style pitch is
// on, and handing back where it stops.
const useReverseTape = (setup: ReverseSetup, clock: TapeClock) => {
  const { mediaRef, mediaId, rate } = setup;
  const { settings } = usePlaybackSettings();
  return useTape({
    mediaId,
    clock,
    isTapePitch: settings.tapePitch,
    level: setup.isMuted ? 0 : settings.volume,
    onStopped: (position) => handBack({ mediaRef, clock, rate }, position),
  });
};

// J at the chosen playback speed, read when the key is pressed; Shift+J at
// half speed.
const useShuttleBack = (shuttle: Shuttle) => {
  const { speed } = usePlaybackSettings().settings;
  return {
    reverse: () => shuttleBack(shuttle, speed),
    slowReverse: () => slowBack(shuttle),
  };
};

// J hands playback to the tape at the middle sample of the frame on
// screen; stopping hands it back at the middle of the frame the tape
// stopped in, so the timecode never jumps at a handover.
const useReversePlayback = (setup: ReverseSetup): ReversePlayback => {
  const { mediaRef, rate } = setup;
  const [clock] = useState(() => createTapeClock(rate));
  const tape = useReverseTape(setup, clock);
  const { reverse, slowReverse } = useShuttleBack({ mediaRef, tape, rate });
  const stopReverse = () => stopTape(tape);
  useTapeRules(setup, clock, tape);
  const canvasRef = useReversePicture(setup, clock);
  return {
    reverse,
    slowReverse,
    stopReverse,
    clock,
    canvasRef,
  };
};

export type { ReversePlayback };
export default useReversePlayback;
