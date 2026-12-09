import { useEffect, useRef, useState } from "react";

import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { History } from "@/lib/history/createHistory";
import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import defaultDetectionValues from "@/lib/detect/defaultDetectionValues";
import canRedo from "@/lib/history/canRedo";
import canUndo from "@/lib/history/canUndo";
import commit from "@/lib/history/commit";
import createHistory from "@/lib/history/createHistory";
import redo from "@/lib/history/redo";
import replacePresent from "@/lib/history/replacePresent";
import undo from "@/lib/history/undo";
import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const isDevelopment = process.env.NODE_ENV === "development";

const useHistoryLog = <Snapshot>(history: History<Snapshot>) => {
  useEffect(() => {
    if (!isDevelopment) return;
    const stack = [...history.past, history.present, ...history.future];
    const index = history.past.length;
    console.log("[undo history]", { snapshot: history.present, stack, index });
  }, [history]);
};

type EditorSnapshot = {
  document: TimelineDocument;
  values: DetectionValues;
  detectedValues: DetectionValues | null;
};

type EditorHistory = History<EditorSnapshot>;

// Settings changes closer together than this are one gesture: one step.
const gestureMilliseconds = 600;

const applyAction = (current: EditorHistory, action: TimelineAction) => {
  const document = timelineReducer(current.present.document, action);
  if (document === current.present.document) return current;
  return commit(current, { ...current.present, document });
};

const applyValues = (
  current: EditorHistory,
  values: DetectionValues,
  isSameGesture: boolean,
) => {
  const next = { ...current.present, values };
  if (isSameGesture) return replacePresent(current, next);
  return commit(current, next);
};

const applyDetection = (
  current: EditorHistory,
  ranges: readonly FrameRange[],
  detectedValues: DetectionValues,
) => {
  const action: TimelineAction = { type: "replaceRegions", ranges };
  const document = timelineReducer(current.present.document, action);
  const next = { ...current.present, document, detectedValues };
  return replacePresent(current, next);
};

type GestureClock = Readonly<{
  isSameGesture: () => boolean;
  endGesture: () => void;
}>;

const useGestureClock = (): GestureClock => {
  const lastChange = useRef(Number.NEGATIVE_INFINITY);
  return {
    isSameGesture: () => {
      const now = performance.now();
      const isSame = now - lastChange.current < gestureMilliseconds;
      lastChange.current = now;
      return isSame;
    },
    // After an undo or redo the next change is a new step, or it would
    // overwrite the step just restored.
    endGesture: () => {
      lastChange.current = Number.NEGATIVE_INFINITY;
    },
  };
};

type SetHistory = (move: (current: EditorHistory) => EditorHistory) => void;

const startHistory = (totalFrames: number): EditorHistory => {
  const document = createTimelineDocument(totalFrames);
  const values = defaultDetectionValues;
  return createHistory({ document, values, detectedValues: null });
};

const createActions = (setHistory: SetHistory, clock: GestureClock) => ({
  edit: (action: TimelineAction) => {
    setHistory((current) => applyAction(current, action));
  },
  changeValues: (values: DetectionValues) => {
    const sameGesture = clock.isSameGesture();
    setHistory((current) => applyValues(current, values, sameGesture));
  },
  recordDetection: (
    ranges: readonly FrameRange[],
    values: DetectionValues,
  ) => {
    setHistory((current) => applyDetection(current, ranges, values));
  },
  undo: () => {
    clock.endGesture();
    setHistory(undo);
  },
  redo: () => {
    clock.endGesture();
    setHistory(redo);
  },
});

// Each undo step holds the regions, the settings, and the settings those
// regions were detected with. Detection runs only when the settings differ
// from the detected ones, so undo (which restores both) never re-detects
// and replaces edited regions.
const useEditorHistory = (totalFrames: number) => {
  const [history, setHistory] = useState(() => startHistory(totalFrames));
  const clock = useGestureClock();
  useHistoryLog(history);
  const { present } = history;
  return {
    document: present.document,
    values: present.values,
    needsDetection: present.values !== present.detectedValues,
    canUndo: canUndo(history),
    canRedo: canRedo(history),
    ...createActions(setHistory, clock),
  };
};

export default useEditorHistory;
