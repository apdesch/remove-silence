import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

import type { RefObject } from "react";
import type { TimelineScroll } from "@/lib/timeline/getTimelineView";

type ScrollRef = RefObject<HTMLDivElement | null>;

const readScroll = (element: HTMLDivElement): TimelineScroll => {
  return { scrollLeft: element.scrollLeft, viewportWidth: element.clientWidth };
};

// Rendered at once so the canvas repaints in the frame that scrolls, not one
// later, which made the waveform lag behind the overlays.
const watchScroll = (element: HTMLDivElement, update: () => void) => {
  const handleScroll = () => flushSync(update);
  element.addEventListener("scroll", handleScroll, { passive: true });
  const observer = new ResizeObserver(update);
  observer.observe(element);
  return () => {
    element.removeEventListener("scroll", handleScroll);
    observer.disconnect();
  };
};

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
    return watchScroll(element, update);
  }, [scrollRef]);
  return scroll;
};

export default useScrollTracking;
