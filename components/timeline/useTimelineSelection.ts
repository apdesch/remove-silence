import { useState } from "react";

import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";

import findSounds from "@/lib/timeline/findSounds";

import useClearOnOutsidePress from "./useClearOnOutsidePress";

type Selection = TrackSelection | null;

type TimelineSelection = {
  select: (selection: Selection) => void;
  region: Region | undefined;
  sound: FrameRange | null;
  key: string | null;
};

type SelectionSource = Readonly<{
  shownRegions: readonly Region[];
  regions: readonly Region[];
  totalFrames: number;
}>;

// A selected sound is found again in the committed regions, so an edit that
// reshapes it (a silence added inside it, a neighbor trimmed) selects what
// it became: the sound holding its start, or else the first it overlaps.
const resolveSound = (selection: Selection, source: SelectionSource) => {
  if (selection?.kind !== "sound") return null;
  const sounds = findSounds(source.regions, source.totalFrames);
  const holding = sounds.find((sound) => {
    return sound.start <= selection.start && selection.start < sound.end;
  });
  const overlapping = sounds.find((sound) => {
    return sound.start < selection.end && sound.end > selection.start;
  });
  return holding ?? overlapping ?? null;
};

// The same keys listTrackItems gives each item.
const keyOf = (selection: Selection, sound: FrameRange | null) => {
  if (selection?.kind === "silence") return selection.id;
  return sound ? `sound-${sound.start}` : null;
};

const useTimelineSelection = (
  source: SelectionSource,
): TimelineSelection => {
  const [selection, setSelection] = useState<Selection>(null);
  useClearOnOutsidePress(selection !== null, () => setSelection(null));
  const sound = resolveSound(selection, source);
  return {
    select: setSelection,
    region: source.shownRegions.find((region) => {
      return selection?.kind === "silence" && region.id === selection.id;
    }),
    sound,
    key: keyOf(selection, sound),
  };
};

export type { TimelineSelection };
export default useTimelineSelection;
