import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

import type { RefObject } from "react";
import type { TimelineScroll } from "@/lib/timeline/getTimelineView";

type ScrollRef = RefObject<HTMLDivElement | null>;

const readScroll = (element: HTMLDivElement): TimelineScroll => {
  return { scrollLeft: element.scrollLeft, viewportWidth: element.clientWidth };
};

const settleDelay = 150;

// A width change, the window being resized, is rendered once it stops: until
// then the browser stretches the canvas's last picture and lays out the
// overlays (placed in percent) without any script, so a drag stays smooth.
// A height change alone, the timeline being dragged taller, renders at once.
const watchSize = (element: HTMLDivElement, update: () => void) => {
  let width = element.clientWidth;
  let timer = 0;
  const observer = new ResizeObserver(() => {
    window.clearTimeout(timer);
    if (element.clientWidth === width) return flushSync(update);
    timer = window.setTimeout(() => {
      width = element.clientWidth;
      update();
    }, settleDelay);
  });
  observer.observe(element);
  return () => {
    window.clearTimeout(timer);
    observer.disconnect();
  };
};

// Rendered at once so the canvas repaints in the frame that scrolls, not one
// later, which made the waveform lag behind the overlays.
const watchScroll = (element: HTMLDivElement, update: () => void) => {
  const updateNow = () => flushSync(update);
  element.addEventListener("scroll", updateNow, { passive: true });
  const stopWatchingSize = watchSize(element, update);
  return () => {
    element.removeEventListener("scroll", updateNow);
    stopWatchingSize();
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
