import { useEffect, useState, type RefObject } from "react";
import type { TimelineScroll } from "@/lib/timeline/getTimelineView";

type ScrollRef = RefObject<HTMLDivElement | null>;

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

export default useScrollTracking;
