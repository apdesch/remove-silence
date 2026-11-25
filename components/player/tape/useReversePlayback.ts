import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import frameAtSample from "@/lib/tape/frameAtSample";
import sampleAtFrameMiddle from "@/lib/tape/sampleAtFrameMiddle";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import createTape, { type Tape } from "./createTape";

type MediaRef = RefObject<HTMLMediaElement | null>;
type ReverseSetup = Readonly<{
  mediaRef: MediaRef;
  mediaId: string;
  rate: FrameRate;
}>;
type ReversePlayback = Readonly<{
  reverse: () => void;
  stopReverse: () => Promise<boolean>;
}>;

// One tape per open file; it only opens audio on the first J.
const useTape = (mediaId: string, onStopped: (position: number) => void) => {
  const tape = useRef<Tape | null>(null);
  const handleStopped = useEffectEvent(onStopped);
  useEffect(() => {
    const created = createTape(mediaId, handleStopped);
    tape.current = created;
    return () => created.close();
  }, [mediaId]);
  return tape;
};

// Pressing Play while the tape runs stops it first, so the two never play
// at once.
const useStopOnPlay = (mediaRef: MediaRef, stop: () => void) => {
  const handlePlay = useEffectEvent(stop);
  useEffect(() => {
    const media = mediaRef.current;
    media?.addEventListener("play", handlePlay);
    return () => media?.removeEventListener("play", handlePlay);
  }, [mediaRef]);
};

const seekToSample = (
  mediaRef: MediaRef,
  position: number,
  rate: FrameRate,
) => {
  const media = mediaRef.current;
  const frame = frameAtSample(position, rate);
  if (media) media.currentTime = frameMiddleSeconds(frame, rate);
};

// J hands playback to the tape at the middle sample of the frame on
// screen; stopping hands it back at the middle of the frame the tape
// stopped in, so the timecode never jumps at a handover.
const useReversePlayback = (setup: ReverseSetup): ReversePlayback => {
  const { mediaRef, mediaId, rate } = setup;
  const settle = (position: number) => seekToSample(mediaRef, position, rate);
  const tape = useTape(mediaId, settle);
  const reverse = () => {
    const media = mediaRef.current;
    if (!media || !tape.current || tape.current.isPlaying()) return;
    media.pause();
    const frame = frameAtSeconds(media.currentTime, rate);
    void tape.current.play(sampleAtFrameMiddle(frame, rate), -1);
  };
  const stopReverse = async () => {
    const position = (await tape.current?.stop()) ?? null;
    if (position !== null) settle(position);
    return position !== null;
  };
  useStopOnPlay(mediaRef, () => void stopReverse());
  return { reverse, stopReverse };
};

export type { ReversePlayback };
export default useReversePlayback;
