import { useEffect, useEffectEvent, useRef } from "react";
import createTape, { type Tape, type TapeMotion } from "./createTape";

type TapeHook = Readonly<{
  mediaId: string;
  clock: TapeMotion;
  onStopped: (position: number) => void;
}>;

// One tape per open file and use (reversing, scrubbing); it only opens
// audio the first time it plays.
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

export default useTape;
