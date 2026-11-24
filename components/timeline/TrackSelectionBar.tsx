import type { FC } from "react";
import formatFrameRange from "@/lib/format/formatFrameRange";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import sequenceRange from "@/lib/timeline/sequenceRange";
import SelectionBar from "./SelectionBar";
import type { TimelineSelection } from "./useTimelineSelection";

type TrackSelectionBarProps = {
  selection: TimelineSelection;
  regions: readonly Region[];
  sequence: Sequence;
  timebase: PlaybackTimebase;
  onToggleKeep: () => void;
  onDelete: () => void;
};

const lastClipReason = "A cut keeps at least one clip.";

// The bar for whatever is selected: a silence, a clip between silences, or
// a clip of the cut sequence. Nothing when nothing is selected.
const TrackSelectionBar: FC<TrackSelectionBarProps> = ({
  selection,
  regions,
  sequence,
  timebase,
  onToggleKeep,
  onDelete,
}) => {
  const { region, clip, cutIndex, cutClip } = selection;
  const actions = { onToggleKeep, onDelete };
  if (region) {
    return (
      <SelectionBar
        name={`Silence ${regions.indexOf(region) + 1}`}
        range={formatFrameRange(region, timebase)}
        keepState={region.state}
        deleteLabel="Delete marker"
        deleteBlockedReason={null}
        {...actions}
      />
    );
  }
  if (clip) {
    return (
      <SelectionBar
        name="Clip"
        range={formatFrameRange(clip, timebase)}
        keepState={null}
        deleteLabel="Delete clip"
        deleteBlockedReason={null}
        {...actions}
      />
    );
  }
  if (!cutClip || cutIndex === null) return null;
  const isLastClip = sequence.clips.length === 1;
  return (
    <SelectionBar
      name={`Clip ${cutIndex + 1}`}
      range={formatFrameRange(sequenceRange(cutClip), timebase)}
      keepState={null}
      deleteLabel="Delete clip"
      deleteBlockedReason={isLastClip ? lastClipReason : null}
      {...actions}
    />
  );
};

export default TrackSelectionBar;
