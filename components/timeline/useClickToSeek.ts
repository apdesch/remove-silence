import { useRef, type MouseEvent, type PointerEvent } from "react";
import getPointerFraction from "@/components/ui/getPointerFraction";
import toSeekSeconds, { type TimelineSeek } from "./toSeekSeconds";

type Point = { x: number; y: number };
type ContentEvent = MouseEvent<HTMLDivElement>;

const dragSlop = 4;

// detail is 0 for Enter or Space on a focused clip or silence: select
// only, no seek.
const isSeekingClick = (event: ContentEvent, pressedAt: Point | null) => {
  const { target, detail, clientX, clientY } = event;
  if (detail === 0 || pressedAt === null) return false;
  if (!(target instanceof Element)) return false;
  if (!target.closest("[data-seeks-on-click]")) return false;
  const moved = Math.hypot(clientX - pressedAt.x, clientY - pressedAt.y);
  return moved <= dragSlop;
};

// Listens on the timeline content, so the clicked spot is measured across
// the whole timeline. A press that moved is a drag and never seeks.
const useClickToSeek = (seek: TimelineSeek) => {
  const pressedAt = useRef<Point | null>(null);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pressedAt.current = { x: event.clientX, y: event.clientY };
  };
  const onClick = (event: ContentEvent) => {
    if (!isSeekingClick(event, pressedAt.current)) return;
    const fraction = getPointerFraction(event);
    seek.onSeek(toSeekSeconds(seek, fraction, event.shiftKey));
  };
  return { onPointerDown, onClick };
};

export default useClickToSeek;
