import { useContext, useRef, useState } from "react";

import type { PointerEvent } from "react";

import ScrubAudioContext from "./ScrubAudioContext";

type DragEvent = PointerEvent<HTMLDivElement>;
type Point = Readonly<{ x: number; y: number }>;

// How far a held pointer moves before a click becomes a drag: a click,
// or a hand settling on the button, only moves the playhead.
const dragPixels = 3;
// Once dragging, a hand resting on the mouse nudges it by less than a
// pixel; those moves are ignored, so the scrub stays silent.
const jitterPixels = 1;


type ScrubTarget = Readonly<{
  // Where the pointer is, in the file's seconds: the place to seek, and
  // (when that's a frame's middle or snapped) the exact place.
  toSeconds: (event: DragEvent) => number;
  toExactSeconds?: (event: DragEvent) => number;
  onSeek: (seconds: number) => void;
}>;

const toPoint = (target: ScrubTarget, event: DragEvent) => {
  const toExactSeconds = target.toExactSeconds ?? target.toSeconds;
  return { seconds: target.toSeconds(event), exact: toExactSeconds(event) };
};

// How far the pointer has come: from the press (whether it's a drag
// yet), and from the last move that counted (whether this one is a
// resting hand's jitter).
const usePointerTravel = () => {
  const pressedAt = useRef<Point>({ x: 0, y: 0 });
  const lastX = useRef(0);
  return {
    press: (event: DragEvent) => {
      pressedAt.current = { x: event.clientX, y: event.clientY };
    },
    hasDragged: (event: DragEvent) => {
      const { x, y } = pressedAt.current;
      const moved = Math.hypot(event.clientX - x, event.clientY - y);
      return moved >= dragPixels;
    },
    isJitter: (event: DragEvent) => {
      const isJitter = Math.abs(event.clientX - lastX.current) < jitterPixels;
      if (!isJitter) lastX.current = event.clientX;
      return isJitter;
    },
  };
};

// A press seeks. Once the held pointer moves 3 px it's a drag, handed to
// the scrub, which plays the sound (with Scrub audio on) while the playhead
// follows the pointer. Shared by the timeline ruler and the stage waveform.
const useScrubDrag = (target: ScrubTarget) => {
  const [isHeld, setIsHeld] = useState(false);
  const isDragging = useRef(false);
  const travel = usePointerTravel();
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
      travel.press(event);
      target.onSeek(target.toSeconds(event));
    },
    onPointerMove: (event: DragEvent) => {
      if (!isHeld) return;
      if (!scrub) return target.onSeek(target.toSeconds(event));
      if (travel.isJitter(event) && isDragging.current) return;
      if (isDragging.current) return scrub.move(toPoint(target, event));
      if (!travel.hasDragged(event)) return;
      isDragging.current = true;
      scrub.start(toPoint(target, event), target.onSeek);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
};

export default useScrubDrag;
