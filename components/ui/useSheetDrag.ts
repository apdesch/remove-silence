import { useState } from "react";

import type { PointerEvent } from "react";

type Drag = Readonly<{ startY: number; lastY: number; lastTime: number }>;
type Release = Readonly<{ offset: number; height: number; speed: number }>;
type GrabEvent = PointerEvent<HTMLElement>;

const slideMilliseconds = 200;

// Past a third of the sheet, or flicked faster than half a pixel per
// millisecond, a drag closes it, as iOS sheets do.
const shouldClose = ({ offset, height, speed }: Release) => {
  return offset > height / 3 || speed > 0.5;
};

const prefersReducedMotion = () => {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

const startDrag = (event: GrabEvent): Drag => {
  event.currentTarget.setPointerCapture(event.pointerId);
  const y = event.clientY;
  return { startY: y, lastY: y, lastTime: event.timeStamp };
};

const moveDrag = (drag: Drag, event: GrabEvent): Drag => {
  return { ...drag, lastY: event.clientY, lastTime: event.timeStamp };
};

const readRelease = (drag: Drag, event: GrabEvent, offset: number) => {
  const elapsed = Math.max(event.timeStamp - drag.lastTime, 1);
  const sheet = event.currentTarget.closest("[role=dialog]");
  const height = sheet instanceof HTMLElement ? sheet.offsetHeight : 0;
  return { offset, height, speed: (event.clientY - drag.lastY) / elapsed };
};

// How far the sheet sits below its place, and sliding it away to close.
const useSheetOffset = (onClose: () => void) => {
  const [offset, setOffset] = useState(0);
  const close = () => {
    onClose();
    setOffset(0);
  };
  const slideAway = (height: number) => {
    if (prefersReducedMotion()) return close();
    setOffset(height);
    window.setTimeout(close, slideMilliseconds);
  };
  return { offset, setOffset, slideAway };
};

type Grab = Readonly<{
  drag: Drag | null;
  setDrag: (drag: Drag | null) => void;
  offset: number;
  setOffset: (offset: number) => void;
  slideAway: (height: number) => void;
}>;

const createGrabHandlers = (grab: Grab) => {
  const { drag, setDrag, offset, setOffset, slideAway } = grab;
  const move = (event: GrabEvent) => {
    if (!drag) return;
    setOffset(Math.max(0, event.clientY - drag.startY));
    setDrag(moveDrag(drag, event));
  };
  const release = (event: GrabEvent) => {
    setDrag(null);
    const ending = drag && readRelease(drag, event, offset);
    if (ending && shouldClose(ending)) return slideAway(ending.height);
    setOffset(0);
  };
  return {
    onPointerDown: (event: GrabEvent) => setDrag(startDrag(event)),
    onPointerMove: move,
    onPointerUp: release,
    onPointerCancel: release,
  };
};

// Dragging the sheet's grab bar down: it follows the finger, then on
// release either springs back or slides away and closes.
const useSheetDrag = (onClose: () => void) => {
  const sheetOffset = useSheetOffset(onClose);
  const [drag, setDrag] = useState<Drag | null>(null);
  const handlers = createGrabHandlers({ ...sheetOffset, drag, setDrag });
  return { offset: sheetOffset.offset, isDragging: drag !== null, handlers };
};

export default useSheetDrag;
