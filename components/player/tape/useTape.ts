import { useEffect, useEffectEvent, useRef } from "react";

import type { Tape, TapeMotion } from "./createTape";

import createTape from "./createTape";

type TapeHook = Readonly<{
  mediaId: string;
  clock: TapeMotion;
  onStopped: (position: number) => void;
  // Read at each play, so a changed setting applies to the next one.
  isTapePitch?: boolean;
  // Volume, or 0 while muted.
  level?: number;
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
  useEffect(() => {
    tape.current?.setLevel(hook.level ?? 1);
  }, [hook.level, mediaId, clock]);
  return tape;
};

export default useTape;
