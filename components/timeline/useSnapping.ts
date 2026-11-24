import type { RefObject } from "react";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import snapFrame from "@/lib/timeline/snapFrame";

type SnapTo = (frame: number, targets: number[], isSnapOff: boolean) => number;

// Snapping reaches this far at every zoom level.
const snapPixels = 8;

const toleranceFor = (contentWidth: number, timelineFrames: number) => {
  if (contentWidth <= 0) return 0;
  return snapPixels / (contentWidth / timelineFrames);
};

// Snaps a frame to the nearest target within 8 px, unless snapping is off
// or ⇧ is held (isSnapOff).
const useSnapping = (
  scrollRef: RefObject<HTMLDivElement | null>,
  timelineFrames: number,
): SnapTo => {
  const { settings } = usePlaybackSettings();
  return (frame, targets, isSnapOff) => {
    if (!settings.snapping || isSnapOff) return frame;
    const contentWidth = scrollRef.current?.scrollWidth ?? 0;
    const tolerance = toleranceFor(contentWidth, timelineFrames);
    return snapFrame(frame, targets, tolerance);
  };
};

export type { SnapTo };
export default useSnapping;
