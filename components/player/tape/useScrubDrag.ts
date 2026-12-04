import { useContext, useState } from "react";

import type { PointerEvent } from "react";

import ScrubAudioContext from "./ScrubAudioContext";

type DragEvent = PointerEvent<HTMLDivElement>;

// A held pointer seeks on every move (seekToPointer returns where it
// went), and with Scrub audio on plays the audio under it. Shared by the
// timeline ruler and the stage waveform.
const useScrubDrag = (seekToPointer: (event: DragEvent) => number) => {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrub = useContext(ScrubAudioContext);
  const stop = () => {
    setIsScrubbing(false);
    scrub?.end();
  };
  return {
    onPointerDown: (event: DragEvent) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsScrubbing(true);
      scrub?.start(seekToPointer(event));
    },
    onPointerMove: (event: DragEvent) => {
      if (isScrubbing) scrub?.move(seekToPointer(event));
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
};

export default useScrubDrag;
