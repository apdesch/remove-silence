import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import getZoomedScroll from "@/lib/timeline/getZoomedScroll";

type ScrollRef = RefObject<HTMLDivElement | null>;
type ZoomBy = (factor: number, anchorX: number) => void;

const computeZoom = (
  element: HTMLDivElement,
  zoom: number,
  factor: number,
  anchorX: number,
  maxZoom: number,
) => {
  const next = Math.min(Math.max(zoom * factor, 1), maxZoom);
  const change = {
    scrollLeft: element.scrollLeft,
    viewportWidth: element.clientWidth,
    fromZoom: zoom,
    toZoom: next,
    anchorX,
  };
  return { next, scrollLeft: getZoomedScroll(change) };
};

// Changes the zoom and, once the wider content is laid out, scrolls so the
// anchor point stays under the pointer.
const useZoomLevel = (scrollRef: ScrollRef, maxZoom: number) => {
  const [zoom, setZoom] = useState(1);
  const pendingScroll = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || pendingScroll.current === null) return;
    element.scrollLeft = pendingScroll.current;
    pendingScroll.current = null;
  }, [zoom, scrollRef]);

  const zoomBy: ZoomBy = (factor, anchorX) => {
    const element = scrollRef.current;
    if (!element) return;
    const zoomed = computeZoom(element, zoom, factor, anchorX, maxZoom);
    pendingScroll.current = zoomed.scrollLeft;
    setZoom(zoomed.next);
  };

  return { zoom, zoomBy };
};

export type { ZoomBy };
export default useZoomLevel;
