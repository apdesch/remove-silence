import { useEffect, useRef } from "react";

import type { RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { DrawRegionAction } from "@/lib/timeline/edits/drawRegion";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

import drawRegion from "@/lib/timeline/edits/drawRegion";
import findSounds from "@/lib/timeline/findSounds";

type DrawDraft = { range: FrameRange; edge: RegionEdge };

type DrawRegion = {
  scrollRef: RefObject<HTMLDivElement | null>;
  regions: readonly Region[];
  totalFrames: number;
  snap: (frame: number, isSnapOff: boolean) => number;
  previewDraw: (draft: DrawDraft | null) => void;
  onEdit: (action: TimelineAction) => void;
  onSelect: (selection: TrackSelection) => void;
};

type DrawRef = RefObject<DrawRegion>;

type Press = Readonly<{
  pointerId: number;
  x: number;
  y: number;
  track: HTMLElement;
  sound: FrameRange;
  from: number;
  isTouch: boolean;
  isArmed: boolean;
  isDrawing: boolean;
  isCanceled: boolean;
  range: FrameRange | null;
  timer: number;
}>;

type Store = { get: () => Press | null; set: (press: Press | null) => void };

const dragStartPixels = 3;
const touchSlopPixels = 8;
const holdMilliseconds = 400;

const createStore = (): Store => {
  let press: Press | null = null;
  return {
    get: () => press,
    set: (next) => {
      press = next;
    },
  };
};

const clamp = (value: number, range: FrameRange) => {
  return Math.min(range.end, Math.max(range.start, value));
};

const readFrame = (track: HTMLElement, clientX: number, total: number) => {
  const bounds = track.getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  return ((clientX - bounds.left) / bounds.width) * total;
};

// The click that ends a drawing drag would select the sound under it.
const swallowNextClick = () => {
  const swallow = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.setTimeout(() => {
    window.removeEventListener("click", swallow, { capture: true });
  }, 0);
};

// The sound a press landed on, from its button's key.
const findPressedSound = (target: EventTarget | null, draw: DrawRegion) => {
  if (!(target instanceof Element)) return null;
  const button = target.closest("[data-overlay-key^='sound-']");
  const track = button?.parentElement;
  if (!button || !track) return null;
  const key = button.getAttribute("data-overlay-key") ?? "";
  const start = Number(key.slice("sound-".length));
  const sounds = findSounds(draw.regions, draw.totalFrames);
  const sound = sounds.find((candidate) => candidate.start === start);
  return sound ? { track, sound } : null;
};

const finish = (store: Store, drawRef: DrawRef) => {
  const press = store.get();
  if (!press) return;
  window.clearTimeout(press.timer);
  store.set(null);
  drawRef.current.previewDraw(null);
};

// Touch draws only after holding still, so a plain drag still pans.
const armAfterHold = (store: Store, pointerId: number) => {
  return window.setTimeout(() => {
    const press = store.get();
    if (press?.pointerId !== pointerId) return;
    store.set({ ...press, isArmed: true, isDrawing: true });
  }, holdMilliseconds);
};

const handleDown = (event: PointerEvent, store: Store, drawRef: DrawRef) => {
  if (event.button !== 0 || store.get()) return;
  const draw = drawRef.current;
  const pressed = findPressedSound(event.target, draw);
  if (!pressed) return;
  const { track, sound } = pressed;
  const isTouch = event.pointerType === "touch";
  const frame = readFrame(track, event.clientX, draw.totalFrames);
  store.set({
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    track,
    sound,
    from: Math.round(clamp(frame, sound)),
    isTouch,
    isArmed: !isTouch,
    isDrawing: false,
    isCanceled: false,
    range: null,
    timer: isTouch ? armAfterHold(store, event.pointerId) : 0,
  });
};

// The drawn range from the press to the pointer, snapped and kept on the
// sound it started on.
const readDraft = (press: Press, event: PointerEvent, draw: DrawRegion) => {
  const raw = readFrame(press.track, event.clientX, draw.totalFrames);
  const to = Math.round(clamp(draw.snap(raw, event.shiftKey), press.sound));
  const range = {
    start: Math.min(press.from, to),
    end: Math.max(press.from, to),
  };
  const edge: RegionEdge = to < press.from ? "start" : "end";
  return range.end > range.start ? { range, edge } : null;
};

// What a move means: a touch that moves before the hold ends is a pan, and
// a mouse needs 3 px before it draws, so a click stays a click.
const readMove = (press: Press, event: PointerEvent) => {
  const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
  const isHolding = press.isTouch && !press.isArmed;
  if (isHolding && moved > touchSlopPixels) return "pan";
  if (isHolding) return "wait";
  if (press.isCanceled) return "wait";
  if (!press.isDrawing && moved < dragStartPixels) return "wait";
  return "draw";
};

const handleMove = (event: PointerEvent, store: Store, drawRef: DrawRef) => {
  const press = store.get();
  if (press?.pointerId !== event.pointerId) return;
  const move = readMove(press, event);
  if (move === "pan") finish(store, drawRef);
  if (move !== "draw") return;
  const draft = readDraft(press, event, drawRef.current);
  store.set({ ...press, isDrawing: true, range: draft?.range ?? null });
  drawRef.current.previewDraw(draft);
};

// One undo step, then the drawn silence (or the one it joined) is selected.
const commit = (range: FrameRange, draw: DrawRegion) => {
  const { regions, totalFrames } = draw;
  const action: DrawRegionAction = { type: "drawRegion", ...range };
  draw.onEdit(action);
  const result = drawRegion({ regions, added: [], totalFrames }, action);
  const drawn = result.regions.find((region) => {
    return region.start <= range.start && range.start < region.end;
  });
  if (drawn) draw.onSelect({ kind: "silence", id: drawn.id });
};

const handleUp = (event: PointerEvent, store: Store, drawRef: DrawRef) => {
  const press = store.get();
  if (press?.pointerId !== event.pointerId) return;
  finish(store, drawRef);
  if (!press.isDrawing) return;
  swallowNextClick();
  if (press.range) commit(press.range, drawRef.current);
};

// Esc drops the drawing but keeps the press until release, so the click
// that ends it is still swallowed.
const handleKey = (event: KeyboardEvent, store: Store, drawRef: DrawRef) => {
  const press = store.get();
  if (event.key !== "Escape" || !press?.isDrawing) return;
  event.stopImmediatePropagation();
  store.set({ ...press, isCanceled: true, range: null });
  drawRef.current.previewDraw(null);
};

// A held touch would scroll the track or open the browser's menu.
const createTouchGuards = (store: Store) => {
  return {
    touchMove: (event: TouchEvent) => {
      if (store.get()?.isArmed && store.get()?.isTouch) event.preventDefault();
    },
    menu: (event: Event) => {
      if (store.get()?.isTouch) event.preventDefault();
    },
  };
};

const listen = (scroller: HTMLElement, drawRef: DrawRef) => {
  const store = createStore();
  const guards = createTouchGuards(store);
  const down = (event: PointerEvent) => handleDown(event, store, drawRef);
  const move = (event: PointerEvent) => handleMove(event, store, drawRef);
  const up = (event: PointerEvent) => handleUp(event, store, drawRef);
  const cancel = () => finish(store, drawRef);
  const key = (event: KeyboardEvent) => handleKey(event, store, drawRef);
  const capture = { capture: true };
  scroller.addEventListener("pointerdown", down);
  scroller.addEventListener("contextmenu", guards.menu);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("touchmove", guards.touchMove, { passive: false });
  window.addEventListener("keydown", key, capture);
  return () => {
    cancel();
    scroller.removeEventListener("pointerdown", down);
    scroller.removeEventListener("contextmenu", guards.menu);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("touchmove", guards.touchMove);
    window.removeEventListener("keydown", key, capture);
  };
};

// Drag on the sound to draw a silence: past 3 px (mouse or pen), or after
// holding still for 400 ms (touch), a silence grows from the press,
// snapped like a trim, and stays on that sound. Release commits one undo
// step and selects it; Esc cancels.
const useDrawRegion = (draw: DrawRegion) => {
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  });
  useEffect(() => {
    const scroller = draw.scrollRef.current;
    if (!scroller) return;
    return listen(scroller, drawRef);
  }, [draw.scrollRef]);
};

export type { DrawDraft };
export default useDrawRegion;
