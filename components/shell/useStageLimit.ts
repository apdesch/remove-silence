import { useEffect } from "react";

import type { RefObject } from "react";

import useScreenSize from "./useScreenSize";

type StageTargets = {
  mainRef: RefObject<HTMLElement | null>;
  stageRef: RefObject<HTMLElement | null>;
  detectionRef: RefObject<HTMLElement | null>;
};

const limitProperty = "--stage-min-height";

// How tall the stage must be for Detection to end just below the marked note:
// the note's place in the panel's content (scrolled or not), then the panel's
// own padding and edge below its scroll area.
const measureLimit = (stage: HTMLElement, detection: HTMLElement) => {
  const note = detection.querySelector("[data-stage-limit]");
  if (!note || note.getClientRects().length === 0) return 0;
  const stageBox = stage.getBoundingClientRect();
  const scrollBox = detection.getBoundingClientRect();
  const noteBottom = note.getBoundingClientRect().bottom + detection.scrollTop;
  const below = stageBox.bottom - scrollBox.bottom;
  return Math.ceil(noteBottom - stageBox.top + below);
};

// Where Detection sits beside the viewer, the timeline stops where the panel
// would still show the Threshold field whole; the grid reads the limit from
// a custom property, so dragging, a saved height and a resized window all
// keep it without re-rendering.
const useStageLimit = (targets: StageTargets, hasColumn: boolean) => {
  const isBeside = useScreenSize() === "desktop" && hasColumn;
  const { mainRef, stageRef, detectionRef } = targets;
  useEffect(() => {
    const main = mainRef.current;
    const stage = stageRef.current;
    const detection = detectionRef.current;
    if (!main || !stage || !detection || !isBeside) return;
    const update = () => {
      const limit = measureLimit(stage, detection);
      if (limit) main.style.setProperty(limitProperty, `${limit}px`);
    };
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    observer.observe(detection);
    return () => {
      observer.disconnect();
      main.style.removeProperty(limitProperty);
    };
  }, [mainRef, stageRef, detectionRef, isBeside]);
};

export default useStageLimit;
