import { useEffect, useEffectEvent, useRef } from "react";
import createTape, { type Tape, type TapeMotion } from "./createTape";

type TapeHook = Readonly<{
  mediaId: string;
  clock: TapeMotion;
  onStopped: (position: number) => void;
  // Read at each play, so a changed setting applies to the next one.
  isTapePitch?: boolean;
}>;

// One tape per open file and use (reversing, scrubbing); it only opens
// audio the first time it plays.
const useTape = (hook: TapeHook) => {
  const { mediaId, clock, onStopped, isTapePitch = false } = hook;
  const tape = useRef<Tape | null>(null);
  const handleStopped = useEffectEvent(onStopped);
  const readTapePitch = useEffectEvent(() => isTapePitch);
  useEffect(() => {
    const created = createTape({
      mediaId,
      clock,
      onStopped: handleStopped,
      readTapePitch,
    });
    tape.current = created;
    return () => created.close();
  }, [mediaId, clock]);
  return tape;
};

export default useTape;
