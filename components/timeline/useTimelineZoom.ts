import type { RefObject } from "react";
import getMaxZoom from "@/lib/timeline/getMaxZoom";
import getTimelineView from "@/lib/timeline/getTimelineView";
import usePinchZoom from "./usePinchZoom";
import useScrollTracking from "./useScrollTracking";
import useWheelZoom from "./useWheelZoom";
import useZoomLevel from "./useZoomLevel";

type ScrollRef = RefObject<HTMLDivElement | null>;

const zoomStep = 1.5;

// Zoom and scroll for the timeline: buttons, Ctrl+wheel and pinch, each
// keeping the point under the pointer still, and the frames now in view.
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
