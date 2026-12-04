import { useEffect } from "react";

import type { RefObject } from "react";
import type { ZoomBy } from "./useZoomLevel";

type ScrollRef = RefObject<HTMLDivElement | null>;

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

export default useWheelZoom;
