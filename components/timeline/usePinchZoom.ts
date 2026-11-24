import { useRef, type PointerEvent } from "react";
import type { ZoomBy } from "./useZoomLevel";

const spreadOf = (touches: Map<number, number>) => {
  const [first = 0, second = 0] = [...touches.values()];
  return Math.abs(first - second);
};

// Two fingers moving apart or together zoom by how far they spread. Touch
// pointers only move while a finger is down, so every move counts.
const usePinchZoom = (zoomBy: ZoomBy) => {
  const touches = useRef(new Map<number, number>());

  const track = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    const previousSpread = spreadOf(touches.current);
    touches.current.set(event.pointerId, event.clientX);
    const spread = spreadOf(touches.current);
    const isPinch = touches.current.size === 2 && previousSpread > 0;
    if (isPinch && spread > 0) zoomBy(spread / previousSpread, 0);
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    return touches.current.delete(event.pointerId);
  };

  return {
    onPointerDown: track,
    onPointerMove: track,
    onPointerUp: release,
    onPointerCancel: release,
  };
};

export default usePinchZoom;
