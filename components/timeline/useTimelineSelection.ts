import { useState } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";
import useClearOnOutsidePress from "./useClearOnOutsidePress";

type Selection = TrackSelection | null;
type TimelineSelection = {
  select: (selection: Selection) => void;
  region: Region | undefined;
  clip: FrameRange | null;
  cutIndex: number | null;
  cutClip: SequenceClip | undefined;
  isEmpty: boolean;
  key: string | null;
};

// The same keys listTrackItems gives each item.
const keyOf = (selection: Selection) => {
  if (!selection) return null;
  if (selection.kind === "silence") return selection.id;
  if (selection.kind === "clip") return `clip-${selection.start}`;
  return `cut-${selection.index}`;
};

const useTimelineSelection = (
  regions: readonly Region[],
  sequence: Sequence,
): TimelineSelection => {
  const [selection, setSelection] = useState<Selection>(null);
  useClearOnOutsidePress(selection !== null, () => setSelection(null));
  const cutIndex = selection?.kind === "cut" ? selection.index : null;
  return {
    select: setSelection,
    region: regions.find((region) => {
      return selection?.kind === "silence" && region.id === selection.id;
    }),
    clip: selection?.kind === "clip" ? selection : null,
    cutIndex,
    cutClip: sequence.clips[cutIndex ?? -1],
    isEmpty: selection === null,
    key: keyOf(selection),
  };
};

export type { TimelineSelection };
export default useTimelineSelection;
