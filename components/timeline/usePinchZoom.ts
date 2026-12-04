import {  useEffect, useRef } from "react";

import type { PointerEvent, RefObject } from "react";
import type { ZoomBy } from "./useZoomLevel";

type Touches = ReadonlyMap<number, number>;
type ScrollRef = RefObject<HTMLDivElement | null>;

const spreadOf = (touches: Touches) => {
  const [first = 0, second = 0] = [...touches.values()];
  return Math.abs(first - second);
};

// How much two fingers spread since the last move; null unless pinching.
// Both sides need two fingers: when the second lands, the one-finger
// "spread" is that finger's distance from 0, which halved the zoom at the
// start of every pinch.
const pinchFactor = (before: Touches, after: Touches) => {
  const isPinch = before.size === 2 && after.size === 2;
  const previous = spreadOf(before);
  const spread = spreadOf(after);
  return isPinch && previous > 0 && spread > 0 ? spread / previous : null;
};

// The point between the two fingers, from the timeline's left edge.
const anchorOf = (touches: Touches, event: PointerEvent<HTMLDivElement>) => {
  const [first = 0, second = 0] = [...touches.values()];
  const left = event.currentTarget.getBoundingClientRect().left;
  return (first + second) / 2 - left;
};

// A finger whose lift was missed would make every later pinch measure
// against a finger that's gone: a third touch starts afresh instead.
const addTouch = (touches: Touches, event: PointerEvent<HTMLDivElement>) => {
  const isNew = !touches.has(event.pointerId);
  const isStale = isNew && touches.size >= 2;
  const next = new Map(isStale ? [] : touches);
  return next.set(event.pointerId, event.clientX);
};

const removeTouch = (touches: Touches, pointerId: number) => {
  const rest = new Map(touches);
  rest.delete(pointerId);
  return rest;
};

// The timeline scrolls natively with one finger (touch-pan-x). With two
// down, that native pan would fight the pinch's own scrolling, so it's
// blocked; the listener can't be passive for that.
const useBlockTwoFingerPan = (scrollRef: ScrollRef) => {
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const block = (event: TouchEvent) => {
      if (event.touches.length >= 2) event.preventDefault();
    };
    element.addEventListener("touchmove", block, { passive: false });
    return () => element.removeEventListener("touchmove", block);
  }, [scrollRef]);
};

// Two fingers moving apart or together zoom by how far they spread, around
// the point between them, like a map. Touch pointers only move while a
// finger is down, so every move counts.
const usePinchZoom = (scrollRef: ScrollRef, zoomBy: ZoomBy) => {
  const touches = useRef<Touches>(new Map());
  useBlockTwoFingerPan(scrollRef);
  const track = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    const before = touches.current;
    touches.current = addTouch(before, event);
    const factor = pinchFactor(before, touches.current);
    if (factor) zoomBy(factor, anchorOf(touches.current, event));
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    touches.current = removeTouch(touches.current, event.pointerId);
  };
  return {
    onPointerDown: track,
    onPointerMove: track,
    onPointerUp: release,
    onPointerCancel: release,
  };
};

export default usePinchZoom;
