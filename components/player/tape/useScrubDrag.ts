import { useContext, useRef, useState } from "react";

import type { PointerEvent } from "react";

import ScrubAudioContext from "./ScrubAudioContext";

type DragEvent = PointerEvent<HTMLDivElement>;
type Point = Readonly<{ x: number; y: number }>;

// How far a held pointer moves before a click becomes a drag: a click,
// or a hand settling on the button, only moves the playhead.
const dragPixels = 3;

const hasDragged = (from: Point, event: DragEvent) => {
  const moved = Math.hypot(event.clientX - from.x, event.clientY - from.y);
  return moved >= dragPixels;
};

// A press seeks (seekToPointer returns where it went). Once the held
// pointer moves 3 px it's a drag: it seeks on every move and, with Scrub
// audio on, plays the audio under it. Shared by the timeline ruler and the
// stage waveform.
const useScrubDrag = (seekToPointer: (event: DragEvent) => number) => {
  const [isHeld, setIsHeld] = useState(false);
  const pressedAt = useRef<Point>({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const scrub = useContext(ScrubAudioContext);
  const stop = () => {
    setIsHeld(false);
    if (isDragging.current) scrub?.end();
    isDragging.current = false;
  };
  return {
    onPointerDown: (event: DragEvent) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsHeld(true);
      pressedAt.current = { x: event.clientX, y: event.clientY };
      seekToPointer(event);
    },
    onPointerMove: (event: DragEvent) => {
      if (!isHeld) return;
      if (isDragging.current) return scrub?.move(seekToPointer(event));
      if (!hasDragged(pressedAt.current, event)) return;
      isDragging.current = true;
      scrub?.start(seekToPointer(event));
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
};

export default useScrubDrag;
