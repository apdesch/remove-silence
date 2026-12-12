import {
  useEffect,
  useState,
} from "react";

import type { KeyboardEvent, RefObject } from "react";
import type { TrackItem } from "@/lib/timeline/listTrackItems";
import type { TimelineSelection } from "./useTimelineSelection";

import readContentWidth from "./readContentWidth";

type TrackTabbing = Readonly<{
  items: readonly TrackItem[];
  selection: TimelineSelection;
  scrollRef: RefObject<HTMLDivElement | null>;
  timelineFrames: number;
}>;

const scrollToItem = (
  scroller: HTMLDivElement,
  item: TrackItem,
  total: number,
) => {
  const x = (item.start / total) * readContentWidth(scroller);
  const right = scroller.scrollLeft + scroller.clientWidth;
  const isInView = x >= scroller.scrollLeft && x < right;
  if (!isInView) scroller.scrollTo({ left: x - scroller.clientWidth / 4 });
};

const findOverlay = (scroller: HTMLDivElement | null, key: string) => {
  const found = scroller?.querySelector(`[data-overlay-key="${key}"]`);
  return found instanceof HTMLElement ? found : null;
};

const findNext = (items: readonly TrackItem[], event: KeyboardEvent) => {
  const target = event.target instanceof HTMLElement ? event.target : null;
  const key = target?.dataset.overlayKey;
  const index = items.findIndex((item) => item.key === key);
  // Tab bound to a shortcut has already run it (useShortcuts).
  const isOwnTab = event.key === "Tab" && !event.defaultPrevented;
  if (!isOwnTab || index < 0) return null;
  return items[index + (event.shiftKey ? -1 : 1)] ?? null;
};

const createTabHandler = (
  tabbing: TrackTabbing,
  requestFocus: (key: string) => void,
) => {
  return (event: KeyboardEvent<HTMLDivElement>) => {
    const next = findNext(tabbing.items, event);
    const scroller = tabbing.scrollRef.current;
    if (!next || !scroller) return false;
    event.preventDefault();
    tabbing.selection.select(next.selection);
    scrollToItem(scroller, next, tabbing.timelineFrames);
    requestFocus(next.key);
    return true;
  };
};

// Tab and ⇧Tab walk the track's items in time order, even those scrolled out
// of the page: the next one is selected (the selected item is always drawn),
// scrolled into view and focused. At either end Tab leaves the timeline.
const useTrackTabbing = (tabbing: TrackTabbing) => {
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const { scrollRef } = tabbing;
  useEffect(() => {
    if (focusKey) findOverlay(scrollRef.current, focusKey)?.focus();
  }, [focusKey, scrollRef]);
  return createTabHandler(tabbing, setFocusKey);
};

export default useTrackTabbing;
