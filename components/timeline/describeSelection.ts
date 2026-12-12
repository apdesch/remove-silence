import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineSelection } from "./useTimelineSelection";

import formatFrameRange from "@/lib/format/formatFrameRange";

type SelectionSummary = Readonly<{
  name: string;
  range: string;
  deleteLabel: string;
}>;

type SelectionContext = Readonly<{
  selection: TimelineSelection;
  regions: readonly Region[];
  sounds: readonly FrameRange[];
  timebase: PlaybackTimebase;
}>;

// What the toolbar says is selected and what its Delete would do, or null
// with nothing selected. Silences and sounds are each numbered from the
// file's start.
const describeSelection = (
  context: SelectionContext,
): SelectionSummary | null => {
  const { selection, regions, sounds, timebase } = context;
  const { region, sound } = selection;
  if (region) {
    return {
      name: `Silence ${regions.indexOf(region) + 1}`,
      range: formatFrameRange(region, timebase),
      deleteLabel: "Delete marker",
    };
  }
  if (!sound) return null;
  const index = sounds.findIndex((each) => each.start === sound.start);
  return {
    name: `Sound ${index + 1}`,
    range: formatFrameRange(sound, timebase),
    deleteLabel: "Mark as silent",
  };
};

export type { SelectionSummary };
export default describeSelection;
