import { useState } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import useClearOnOutsidePress from "./useClearOnOutsidePress";

type Selection =
  | { kind: "silence"; id: string }
  | { kind: "clip"; start: number; end: number }
  | { kind: "cut"; index: number }
  | null;
type TimelineSelection = {
  select: (selection: Selection) => void;
  region: Region | undefined;
  clip: FrameRange | null;
  cutIndex: number | null;
  cutClip: SequenceClip | undefined;
  isEmpty: boolean;
};

// What's selected on the track: a silence, a clip between silences, or a
// clip after a cut. A press outside the timeline clears it.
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
  };
};

export type { TimelineSelection };
export default useTimelineSelection;
