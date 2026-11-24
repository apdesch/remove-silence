import type { FC } from "react";
import formatFrameRange from "@/lib/format/formatFrameRange";
import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SequenceClip } from "@/lib/timeline/buildSequence";
import findClips from "@/lib/timeline/findClips";
import sequenceRange from "@/lib/timeline/sequenceRange";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import ClipOverlay from "./ClipOverlay";
import CutClipOverlay from "./CutClipOverlay";
import RegionOverlay from "./RegionOverlay";
import type { CutEditingState } from "./useCutEditing";
import type { RegionTrimState } from "./useRegionTrimDraft";
import type { TimelineSelection } from "./useTimelineSelection";

type TrackOverlaysProps = {
  totalFrames: number;
  timebase: PlaybackTimebase;
  selection: TimelineSelection;
  regionTrim: RegionTrimState;
  cutEditing: CutEditingState;
  onEdit: (action: TimelineAction) => void;
};

const edgeTimecodes = (clip: SequenceClip, timebase: PlaybackTimebase) => {
  const { start, end } = sequenceRange(clip);
  const format = (frame: number) => formatTimelineFrame(frame, timebase);
  return { start: format(start), end: format(end) };
};

// The focusable layer over the waveform. Before a cut: the clips between
// silences and the silences themselves. After one: the cut sequence's
// clips, at their sequence positions.
const TrackOverlays: FC<TrackOverlaysProps> = ({
  totalFrames,
  timebase,
  selection,
  regionTrim,
  cutEditing,
  onEdit,
}) => {
  const { sequence, draft: cutDraft } = cutEditing;
  const { shownRegions, draft: trimDraft } = regionTrim;
  if (sequence.isCut) {
    return sequence.clips.map((clip, index) => (
      <CutClipOverlay
        key={index}
        clip={clip}
        index={index}
        timelineFrames={sequence.totalFrames}
        label={formatFrameRange(sequenceRange(clip), timebase)}
        edgeTimecodes={edgeTimecodes(clip, timebase)}
        isSelected={selection.cutIndex === index}
        draggingEdge={cutDraft?.index === index ? cutDraft.edge : null}
        onSelect={(picked) => selection.select({ kind: "cut", index: picked })}
        onTrimPreview={cutEditing.preview}
        onTrimRelease={cutEditing.commit}
        onTrimStep={cutEditing.step}
      />
    ));
  }
  return (
    <>
      {findClips(shownRegions, totalFrames).map((clip, index) => (
        <ClipOverlay
          key={clip.start}
          clip={clip}
          index={index}
          totalFrames={totalFrames}
          label={formatFrameRange(clip, timebase)}
          isSelected={selection.clip?.start === clip.start}
          onSelect={(picked) => selection.select({ kind: "clip", ...picked })}
        />
      ))}
      {shownRegions.map((region, index) => (
        <RegionOverlay
          key={region.id}
          region={region}
          index={index}
          totalFrames={totalFrames}
          timebase={timebase}
          isSelected={region.id === selection.region?.id}
          draggingEdge={trimDraft?.id === region.id ? trimDraft.edge : null}
          onSelect={(id) => selection.select({ kind: "silence", id })}
          onTrimPreview={regionTrim.preview}
          onTrimRelease={regionTrim.commit}
          onTrim={(request) => onEdit({ type: "trimRegion", ...request })}
        />
      ))}
    </>
  );
};

export default TrackOverlays;
