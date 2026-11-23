import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import getMaxZoom from "@/lib/timeline/getMaxZoom";
import getTimelineView, {
  type TimelineScroll,
} from "@/lib/timeline/getTimelineView";
import getZoomedScroll from "@/lib/timeline/getZoomedScroll";

type ScrollRef = RefObject<HTMLDivElement | null>;
type ZoomBy = (factor: number, anchorX: number) => void;

const zoomStep = 1.5;

const readScroll = (element: HTMLDivElement): TimelineScroll => {
  return { scrollLeft: element.scrollLeft, viewportWidth: element.clientWidth };
};

// Follows scrolling and resizing, so the canvas knows what's in view.
const useScrollTracking = (scrollRef: ScrollRef) => {
  const [scroll, setScroll] = useState<TimelineScroll>({
    scrollLeft: 0,
    viewportWidth: 0,
  });
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () => setScroll(readScroll(element));
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [scrollRef]);
  return scroll;
};

const computeZoom = (
  element: HTMLDivElement,
  zoom: number,
  factor: number,
  anchorX: number,
  maxZoom: number,
) => {
  const next = Math.min(Math.max(zoom * factor, 1), maxZoom);
  const scroll = readScroll(element);
  const change = {
    ...scroll,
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

// Ctrl+wheel and trackpad pinch (which arrives as Ctrl+wheel) zoom around
// the pointer. The listener isn't passive, so the page itself doesn't zoom.
const useWheelZoom = (scrollRef: ScrollRef, zoomBy: ZoomBy) => {
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const anchorX = event.clientX - element.getBoundingClientRect().left;
      zoomBy(Math.exp(-event.deltaY / 200), anchorX);
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [scrollRef, zoomBy]);
};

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

const useTimelineZoom = (scrollRef: ScrollRef, totalFrames: number) => {
  const scroll = useScrollTracking(scrollRef);
  const maxZoom = getMaxZoom(totalFrames, scroll.viewportWidth);
  const { zoom, zoomBy } = useZoomLevel(scrollRef, maxZoom);
  const center = scroll.viewportWidth / 2;
  useWheelZoom(scrollRef, zoomBy);
  return {
    zoom,
    view: getTimelineView(scroll, zoom, totalFrames),
    pinchHandlers: usePinchZoom(zoomBy),
    zoomIn: () => zoomBy(zoomStep, center),
    zoomOut: () => zoomBy(1 / zoomStep, center),
    zoomToFit: () => zoomBy(1 / zoom, 0),
    canZoomIn: zoom < maxZoom,
    canZoomOut: zoom > 1,
  };
};

export default useTimelineZoom;
