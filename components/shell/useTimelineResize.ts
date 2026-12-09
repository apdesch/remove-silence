import { useRef, useState } from "react";

import type { KeyboardEvent, PointerEvent, RefObject } from "react";

import toTimelineRows from "./toTimelineRows";
import useTimelineHeight from "./useTimelineHeight";

type ResizeTargets = {
  mainRef: RefObject<HTMLElement | null>;
  timelineRef: RefObject<HTMLElement | null>;
};

type Resizer = {
  shownHeight: () => number;
  preview: (height: number) => void;
  commit: () => void;
};

type DragStart = { pointerY: number; height: number };

// The grid's own height, inside its padding: what a row's % refers to.
const workspaceHeight = (main: HTMLElement) => {
  const style = getComputedStyle(main);
  const top = parseFloat(style.paddingTop);
  return main.clientHeight - top - parseFloat(style.paddingBottom);
};

const keySteps: Readonly<Record<string, number>> = {
  ArrowUp: 16,
  ArrowDown: -16,
};

const useResizeDrag = ({ shownHeight, preview, commit }: Resizer) => {
  const dragStart = useRef<DragStart | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { pointerY: event.clientY, height: shownHeight() };
    setIsDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const start = dragStart.current;
    if (start) preview(start.height + start.pointerY - event.clientY);
  };
  const onPointerEnd = () => {
    if (!dragStart.current) return;
    dragStart.current = null;
    setIsDragging(false);
    commit();
  };
  return {
    isDragging,
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };
};

// Drags write the grid rows straight onto the page, so the workspace doesn't
// re-render on every pointer move; the height the grid actually gave the
// timeline is saved once, when the drag ends.
const useTimelineResize = ({ mainRef, timelineRef }: ResizeTargets) => {
  const { saveShare, resetHeight } = useTimelineHeight();
  const shownHeight = () => timelineRef.current?.offsetHeight ?? 0;
  const setRows = (size: string) => {
    const main = mainRef.current;
    if (main) main.style.gridTemplateRows = size;
  };
  const preview = (height: number) => {
    setRows(toTimelineRows(`${Math.max(0, height)}px`));
  };
  const commit = () => {
    const shown = shownHeight();
    const space = mainRef.current ? workspaceHeight(mainRef.current) : 0;
    if (!shown || !space) return;
    setRows(toTimelineRows(`${shown / space * 100}%`));
    saveShare(shown / space);
  };
  const drag = useResizeDrag({ shownHeight, preview, commit });
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = keySteps[event.key];
    if (event.key === "Home") resetHeight();
    if (step) preview(shownHeight() + step);
    if (step) commit();
    if (step || event.key === "Home") event.preventDefault();
  };
  return { ...drag, onKeyDown, onDoubleClick: resetHeight };
};

export default useTimelineResize;
