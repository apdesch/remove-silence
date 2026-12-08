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

const useGestureClock = () => {
  const lastChange = useRef(Number.NEGATIVE_INFINITY);
  return () => {
    const now = performance.now();
    const isSameGesture = now - lastChange.current < gestureMilliseconds;
    lastChange.current = now;
    return isSameGesture;
  };
};

type SetHistory = (move: (current: EditorHistory) => EditorHistory) => void;

const startHistory = (totalFrames: number): EditorHistory => {
  const document = createTimelineDocument(totalFrames);
  const values = defaultDetectionValues;
  return createHistory({ document, values, detectedValues: null });
};

const createActions = (
  setHistory: SetHistory,
  isSameGesture: () => boolean,
) => ({
  edit: (action: TimelineAction) => {
    setHistory((current) => applyAction(current, action));
  },
  changeValues: (values: DetectionValues) => {
    const sameGesture = isSameGesture();
    setHistory((current) => applyValues(current, values, sameGesture));
  },
  recordDetection: (
    ranges: readonly FrameRange[],
    values: DetectionValues,
  ) => {
    setHistory((current) => applyDetection(current, ranges, values));
  },
  undo: () => setHistory(undo),
  redo: () => setHistory(redo),
});

// Each undo step holds the regions, the settings, and the settings those
// regions were detected with. Detection runs only when the settings differ
// from the detected ones, so undo (which restores both) never re-detects
// and replaces edited regions.
const useEditorHistory = (totalFrames: number) => {
  const [history, setHistory] = useState(() => startHistory(totalFrames));
  const isSameGesture = useGestureClock();
  useHistoryLog(history);
  const { present } = history;
  return {
    document: present.document,
    values: present.values,
    needsDetection: present.values !== present.detectedValues,
    canUndo: canUndo(history),
    canRedo: canRedo(history),
    ...createActions(setHistory, isSameGesture),
  };
};

export default useEditorHistory;
