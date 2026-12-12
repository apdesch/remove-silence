import { useLayoutEffect, useRef, useState } from "react";

import type { RefObject } from "react";

import getZoomedScroll from "@/lib/timeline/getZoomedScroll";

type ScrollRef = RefObject<HTMLDivElement | null>;
type ZoomBy = (factor: number, anchorX: number) => void;

// The zoom and scroll the next paint will show. A pinch or wheel sends
// several steps per frame; each must build on the last one, not on the
// zoom React last drew, or the steps overwrite each other and the zoom
// jumps back.
type Latest = Readonly<{ zoom: number; scrollLeft: number | null }>;

type ZoomStep = Readonly<{
  factor: number;
  anchorX: number;
  maxZoom: number;
}>;

const planZoom = (
  element: HTMLDivElement,
  latest: Latest,
  step: ZoomStep,
): Latest => {
  const zoom = Math.min(Math.max(latest.zoom * step.factor, 1), step.maxZoom);
  const change = {
    scrollLeft: latest.scrollLeft ?? element.scrollLeft,
    viewportWidth: element.clientWidth,
    fromZoom: latest.zoom,
    toZoom: zoom,
    anchorX: step.anchorX,
  };
  return { zoom, scrollLeft: getZoomedScroll(change) };
};

// Changes the zoom and, once the wider content is laid out, scrolls so the
// anchor point stays under the pointer.
const useZoomLevel = (scrollRef: ScrollRef, maxZoom: number) => {
  const [zoom, setZoom] = useState(1);
  const latest = useRef<Latest>({ zoom: 1, scrollLeft: null });

  useLayoutEffect(() => {
    const element = scrollRef.current;
    const { scrollLeft } = latest.current;
    if (!element || scrollLeft === null) return;
    // Rounded here: WebKit drops the fraction instead, so each zoom step
    // crept a pixel to the left.
    element.scrollLeft = Math.round(scrollLeft);
    latest.current = { zoom, scrollLeft: null };
  }, [zoom, scrollRef]);

  const zoomBy: ZoomBy = (factor, anchorX) => {
    const element = scrollRef.current;
    if (!element) return;
    const step = { factor, anchorX, maxZoom };
    latest.current = planZoom(element, latest.current, step);
    setZoom(latest.current.zoom);
  };

  return { zoom, zoomBy };
};

export type { ZoomBy };
export default useZoomLevel;
