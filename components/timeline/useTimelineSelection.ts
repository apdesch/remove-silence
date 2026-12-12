import { useState } from "react";

import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";

import useClearOnOutsidePress from "./useClearOnOutsidePress";

type Selection = TrackSelection | null;

type TimelineSelection = {
  select: (selection: Selection) => void;
  region: Region | undefined;
  sound: FrameRange | null;
  key: string | null;
};

// The same keys listTrackItems gives each item.
const keyOf = (selection: Selection) => {
  if (!selection) return null;
  if (selection.kind === "silence") return selection.id;
  return `sound-${selection.start}`;
};

const useTimelineSelection = (
  regions: readonly Region[],
): TimelineSelection => {
  const [selection, setSelection] = useState<Selection>(null);
  useClearOnOutsidePress(selection !== null, () => setSelection(null));
  return {
    select: setSelection,
    region: regions.find((region) => {
      return selection?.kind === "silence" && region.id === selection.id;
    }),
    sound: selection?.kind === "sound" ? selection : null,
    key: keyOf(selection),
  };
};

export type { TimelineSelection };
export default useTimelineSelection;
