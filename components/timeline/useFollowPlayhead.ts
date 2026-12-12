import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";

import type { RefObject } from "react";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";

import getFollowScroll from "@/lib/timeline/getFollowScroll";

import readContentWidth from "./readContentWidth";

type ScrollRef = RefObject<HTMLDivElement | null>;

const manualEvents = ["wheel", "touchmove"];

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

// While a pointer is held on the timeline (dragging the playhead or a trim
// handle) following waits: scrolling under a held pointer would move it to
// a new time, which would scroll again, running the playhead off.
type HeldChange = (isHeld: boolean) => void;

const watchHeldPointer = (element: HTMLElement, onChange: HeldChange) => {
  const press = () => onChange(true);
  const release = () => onChange(false);
  element.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  return () => {
    element.removeEventListener("pointerdown", press);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
  };
};

const useHeldPointer = (scrollRef: ScrollRef) => {
  const isHeld = useRef(false);
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    return watchHeldPointer(element, (held) => {
      isHeld.current = held;
    });
  }, [scrollRef]);
  return isHeld;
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
  frame: number;
  playheadX: number;
  isPlaying: boolean;
  mode: FollowMode;
}>;

type Place = Readonly<{
  mode: FollowMode;
  direction: number;
  playheadX: number;
}>;

const nextScroll = (element: HTMLDivElement, place: Place) => {
  return getFollowScroll({
    ...place,
    scrollLeft: element.scrollLeft,
    viewWidth: element.clientWidth,
    contentWidth: readContentWidth(element),
  });
};

// A changed follow mode applies at once, even paused or after scrolling by
// hand: switching to Fixed centers the playhead now, not on the next play.
const useApplyModeChange = (
  scrollRef: ScrollRef,
  mode: FollowMode,
  playheadX: number,
) => {
  const apply = useEffectEvent(() => {
    const element = scrollRef.current;
    const place = { mode, direction: 1, playheadX };
    const next = element ? nextScroll(element, place) : null;
    if (element && next !== null) element.scrollLeft = next;
  });
  useLayoutEffect(() => apply(), [mode]);
};

// Where to scroll to center a playhead that's out of view, or null.
const findRevealScroll = (element: HTMLDivElement, playheadX: number) => {
  const { scrollLeft, clientWidth } = element;
  const isBefore = playheadX < scrollLeft;
  const isAfter = playheadX > scrollLeft + clientWidth;
  if (!isBefore && !isAfter) return null;
  const maxScroll = Math.max(readContentWidth(element) - clientWidth, 0);
  const centered = playheadX - clientWidth / 2;
  return Math.round(Math.min(Math.max(centered, 0), maxScroll));
};

// Stopped, a jump elsewhere (a click on the viewer's waveform, the next
// silence, Home or End) that lands outside the view centers the playhead.
// It watches the frame, not the pixel, so zooming never scrolls.
const useRevealJumps = (
  follow: FollowPlayhead,
  isHeld: RefObject<boolean>,
) => {
  const { scrollRef, frame, playheadX, isPlaying } = follow;
  const previousFrame = useRef(frame);
  useLayoutEffect(() => {
    const isJump = frame !== previousFrame.current;
    previousFrame.current = frame;
    const element = scrollRef.current;
    if (!element || !isJump || isPlaying || isHeld.current) return;
    const next = findRevealScroll(element, playheadX);
    if (next !== null) element.scrollLeft = next;
  }, [scrollRef, frame, playheadX, isPlaying, isHeld]);
};

const useFollowPlayhead = (follow: FollowPlayhead) => {
  const { scrollRef, playheadX, isPlaying, mode } = follow;
  const isPaused = usePauseOnManualScroll(scrollRef, isPlaying);
  const isHeld = useHeldPointer(scrollRef);
  const previousX = useRef(playheadX);
  useApplyModeChange(scrollRef, mode, playheadX);
  useRevealJumps(follow, isHeld);
  useLayoutEffect(() => {
    const direction = playheadX < previousX.current ? -1 : 1;
    previousX.current = playheadX;
    const element = scrollRef.current;
    const isWaiting = isPaused.current || isHeld.current;
    if (!element || !isPlaying || isWaiting) return;
    const next = nextScroll(element, { mode, direction, playheadX });
    if (next !== null) element.scrollLeft = next;
  }, [scrollRef, playheadX, isPlaying, mode, isPaused, isHeld]);
};

export default useFollowPlayhead;
