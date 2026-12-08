import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineSelection } from "./useTimelineSelection";

import formatFrameRange from "@/lib/format/formatFrameRange";
import sequenceRange from "@/lib/timeline/sequenceRange";

type SelectionSummary = Readonly<{
  name: string;
  range: string;
  deleteLabel: string;
  canDelete: boolean;
}>;

type SelectionContext = Readonly<{
  selection: TimelineSelection;
  regions: readonly Region[];
  sequence: Sequence;
  timebase: PlaybackTimebase;
}>;

const lastClipLabel = "Delete clip (a cut keeps at least one clip)";

const regionSummary = (name: string, range: string): SelectionSummary => {
  return {
    name,
    range,
    deleteLabel: "Delete marker",
    canDelete: true,
  };
};

const clipSummary = (name: string, range: string): SelectionSummary => {
  return {
    name,
    range,
    deleteLabel: "Delete clip",
    canDelete: true,
  };
};

// After a cut, the last clip can't be deleted: a sequence needs a length.
const cutClipSummary = (
  context: SelectionContext,
  index: number,
  range: FrameRange,
): SelectionSummary => {
  const canDelete = context.sequence.clips.length > 1;
  return {
    name: `Clip ${index + 1}`,
    range: formatFrameRange(range, context.timebase),
    deleteLabel: canDelete ? "Delete clip" : lastClipLabel,
    canDelete,
  };
};

// What the toolbar says is selected and what its Delete would remove, or
// null with nothing selected.
const describeSelection = (
  context: SelectionContext,
): SelectionSummary | null => {
  const { selection, regions, timebase } = context;
  const { region, clip, cutIndex, cutClip } = selection;
  if (region) {
    const name = `Silence ${regions.indexOf(region) + 1}`;
    return regionSummary(name, formatFrameRange(region, timebase));
  }
  if (clip) return clipSummary("Clip", formatFrameRange(clip, timebase));
  if (!cutClip || cutIndex === null) return null;
  return cutClipSummary(context, cutIndex, sequenceRange(cutClip));
};

export type { SelectionSummary };
export default describeSelection;
