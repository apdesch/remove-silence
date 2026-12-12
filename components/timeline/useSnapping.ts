import type { RefObject } from "react";

import snapFrame from "@/lib/timeline/snapFrame";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

import readContentWidth from "./readContentWidth";

type SnapTo = (frame: number, targets: number[], isSnapOff: boolean) => number;

const snapPixels = 8;

const toleranceFor = (contentWidth: number, timelineFrames: number) => {
  if (contentWidth <= 0) return 0;
  return snapPixels / (contentWidth / timelineFrames);
};

const useSnapping = (
  scrollRef: RefObject<HTMLDivElement | null>,
  timelineFrames: number,
): SnapTo => {
  const { settings } = usePlaybackSettings();
  return (frame, targets, isSnapOff) => {
    if (!settings.snapping || isSnapOff) return frame;
    const scroller = scrollRef.current;
    const contentWidth = scroller ? readContentWidth(scroller) : 0;
    const tolerance = toleranceFor(contentWidth, timelineFrames);
    return snapFrame(frame, targets, tolerance);
  };
};

export type { SnapTo };
export default useSnapping;
