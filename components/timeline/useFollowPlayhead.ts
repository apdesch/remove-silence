import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";
import getFollowScroll from "@/lib/timeline/getFollowScroll";

type ScrollRef = RefObject<HTMLDivElement | null>;

const manualEvents = ["wheel", "touchmove"];

// Wheel, touch, or a press on the scrollbar itself (the scroll box is the
// target only there) is the user scrolling by hand.
const listenForManualScroll = (element: HTMLElement, pause: () => void) => {
  const handlePress = (event: PointerEvent) => {
    if (event.target === element) pause();
  };
  const events = manualEvents;
  const options = { passive: true };
  for (const name of events) element.addEventListener(name, pause, options);
  element.addEventListener("pointerdown", handlePress);
  return () => {
    for (const name of events) element.removeEventListener(name, pause);
    element.removeEventListener("pointerdown", handlePress);
  };
};

// Scrolling by hand while playing stops following until the next play, so
// the view doesn't snap back.
const usePauseOnManualScroll = (scrollRef: ScrollRef, isPlaying: boolean) => {
  const isPaused = useRef(false);
  useEffect(() => {
    if (isPlaying) isPaused.current = false;
  }, [isPlaying]);
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    return listenForManualScroll(element, () => {
      isPaused.current = true;
    });
  }, [scrollRef]);
  return isPaused;
};

type FollowPlayhead = Readonly<{
  scrollRef: ScrollRef;
  fraction: number;
  isPlaying: boolean;
  mode: FollowMode;
}>;

const useFollowPlayhead = (follow: FollowPlayhead) => {
  const { scrollRef, fraction, isPlaying, mode } = follow;
  const isPaused = usePauseOnManualScroll(scrollRef, isPlaying);
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !isPlaying || isPaused.current) return;
    const next = getFollowScroll({
      mode,
      playheadX: fraction * element.scrollWidth,
      scrollLeft: element.scrollLeft,
      viewWidth: element.clientWidth,
      contentWidth: element.scrollWidth,
    });
    if (next !== null) element.scrollLeft = next;
  }, [scrollRef, fraction, isPlaying, mode, isPaused]);
};

export default useFollowPlayhead;
