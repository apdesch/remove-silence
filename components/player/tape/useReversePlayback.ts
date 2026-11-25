import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import frameAtSample from "@/lib/tape/frameAtSample";
import sampleAtFrameMiddle from "@/lib/tape/sampleAtFrameMiddle";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import createTape, { type Tape } from "./createTape";
import createTapeClock, { type TapeClock } from "./createTapeClock";

type MediaRef = RefObject<HTMLMediaElement | null>;
type ReverseSetup = Readonly<{
  mediaRef: MediaRef;
  mediaId: string;
  rate: FrameRate;
}>;
type ReversePlayback = Readonly<{
  reverse: () => void;
  stopReverse: () => Promise<boolean>;
  clock: TapeClock;
}>;
type TapeHook = Readonly<{
  mediaId: string;
  clock: TapeClock;
  onStopped: (position: number) => void;
}>;

// One tape per open file; it only opens audio on the first J.
const useTape = ({ mediaId, clock, onStopped }: TapeHook) => {
  const tape = useRef<Tape | null>(null);
  const handleStopped = useEffectEvent(onStopped);
  useEffect(() => {
    const created = createTape({ mediaId, clock, onStopped: handleStopped });
    tape.current = created;
    return () => created.close();
  }, [mediaId, clock]);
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

// J hands playback to the tape at the middle sample of the frame on
// screen; stopping hands it back at the middle of the frame the tape
// stopped in, so the timecode never jumps at a handover.
const useReversePlayback = (setup: ReverseSetup): ReversePlayback => {
  const { mediaRef, mediaId, rate } = setup;
  const [clock] = useState(() => createTapeClock(rate));
  const settle = (position: number) => {
    handBack({ mediaRef, clock, rate }, position);
  };
  const tape = useTape({ mediaId, clock, onStopped: settle });
  const reverse = () => {
    const media = mediaRef.current;
    if (!media || !tape.current || tape.current.isPlaying()) return;
    media.pause();
    const frame = frameAtSeconds(media.currentTime, rate);
    void tape.current.play(sampleAtFrameMiddle(frame, rate), -1);
  };
  const stopReverse = async () => {
    return ((await tape.current?.stop()) ?? null) !== null;
  };
  useStopOnPlay(mediaRef, () => void stopReverse());
  return { reverse, stopReverse, clock };
};

export type { ReversePlayback };
export default useReversePlayback;
