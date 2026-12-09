import { useEffect, useState } from "react";

type Finger = Readonly<{ id: number; x: number; y: number }>;

type TouchLog = Readonly<{
  fingers: readonly Finger[];
  lines: readonly string[];
}>;

const pointerTypes = [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
];

const touchTypes = ["touchstart", "touchend", "touchcancel"];
const lineCount = 8;

const moveFinger = (fingers: readonly Finger[], event: PointerEvent) => {
  const rest = fingers.filter((finger) => finger.id !== event.pointerId);
  const isLifted = event.type === "pointerup" || event.type === "pointercancel";
  if (isLifted) return rest;
  return [...rest, { id: event.pointerId, x: event.clientX, y: event.clientY }];
};

// Desktop Firefox has no TouchEvent at all, so the count is read loosely.
const describeTouch = (event: Event) => {
  const touches: unknown = Reflect.get(event, "touches");
  const count = touches instanceof Object ? Reflect.get(touches, "length") : 0;
  return `${event.type.replace("touch", "touch ")} (${String(count)} down)`;
};

const describePointer = (event: PointerEvent) => {
  return `${event.type.replace("pointer", "")} #${event.pointerId % 100}`;
};

const listenAll = (types: readonly string[], listener: EventListener) => {
  for (const type of types) window.addEventListener(type, listener, true);
  return () => {
    for (const type of types) window.removeEventListener(type, listener, true);
  };
};

type SetLog = (update: (current: TouchLog) => TouchLog) => void;

const addLine = (current: TouchLog, line: string): TouchLog => {
  return { ...current, lines: [line, ...current.lines].slice(0, lineCount) };
};

const createPointerListener = (setLog: SetLog) => {
  return (event: Event) => {
    if (!(event instanceof PointerEvent)) return;
    if (event.pointerType !== "touch") return;
    setLog((current) => {
      const moved = { ...current, fingers: moveFinger(current.fingers, event) };
      const isMove = event.type === "pointermove";
      return isMove ? moved : addLine(moved, describePointer(event));
    });
  };
};

// Every finger on the screen and the last pointer and touch events, for
// filming touch bugs (pnpm dev:lan --touch-debug). Moves aren't logged:
// they'd push everything else out.
const useTouchLog = (): TouchLog => {
  const [log, setLog] = useState<TouchLog>({ fingers: [], lines: [] });
  useEffect(() => {
    const onTouch = (event: Event) => {
      setLog((current) => addLine(current, describeTouch(event)));
    };
    const stopPointers = listenAll(pointerTypes, createPointerListener(setLog));
    const stopTouches = listenAll(touchTypes, onTouch);
    return () => {
      stopPointers();
      stopTouches();
    };
  }, []);
  return log;
};

export default useTouchLog;
