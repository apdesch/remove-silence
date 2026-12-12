import type { RefObject } from "react";

import getMaxZoom from "@/lib/timeline/getMaxZoom";
import getTimelineView from "@/lib/timeline/getTimelineView";

import usePinchZoom from "./usePinchZoom";
import usePlayheadZoom from "./usePlayheadZoom";
import useScrollTracking from "./useScrollTracking";
import useWheelZoom from "./useWheelZoom";
import useZoomLevel from "./useZoomLevel";

type ScrollRef = RefObject<HTMLDivElement | null>;
type ReadFraction = () => number | null;

const zoomStep = 1.5;

const useTimelineZoom = (
  scrollRef: ScrollRef,
  totalFrames: number,
  readPlayheadFraction: ReadFraction,
) => {
  const scroll = useScrollTracking(scrollRef);
  const maxZoom = getMaxZoom(totalFrames, scroll.viewportWidth);
  const { zoom, zoomBy } = useZoomLevel(scrollRef, maxZoom);
  useWheelZoom(scrollRef, zoomBy);
  const zoomAtPlayhead = usePlayheadZoom({
    scrollRef,
    zoom,
    zoomBy,
    readPlayheadFraction,
  });
  return {
    zoom,
    contentWidth: scroll.viewportWidth * zoom,
    view: getTimelineView(scroll, zoom, totalFrames),
    pinchHandlers: usePinchZoom(scrollRef, zoomBy),
    zoomIn: () => zoomAtPlayhead(zoomStep),
    zoomOut: () => zoomAtPlayhead(1 / zoomStep),
    zoomToFit: () => zoomBy(1 / zoom, 0),
    canZoomIn: zoom < maxZoom,
    canZoomOut: zoom > 1,
  };
};

export default useTimelineZoom;
