import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { CutEditingState } from "./useCutEditing";
import type { RegionTrimState } from "./useRegionTrimDraft";
import type { TimelineSelection } from "./useTimelineSelection";

import formatFrameRange from "@/lib/format/formatFrameRange";
import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import findClips from "@/lib/timeline/findClips";
import sequenceRange from "@/lib/timeline/sequenceRange";

import ClipOverlay from "./ClipOverlay";
import CutClipOverlay from "./CutClipOverlay";
import RegionOverlay from "./RegionOverlay";

type TrackOverlaysProps = {
  totalFrames: number;
  timebase: PlaybackTimebase;
  selection: TimelineSelection;
  regionTrim: RegionTrimState;
  cutEditing: CutEditingState;
  onEdit: (action: TimelineAction) => void;
  overlayWindow: FrameRange;
  tabStopKey: string | null;
};

const edgeTimecodes = (clip: SequenceClip, timebase: PlaybackTimebase) => {
  const { start, end } = sequenceRange(clip);
  const format = (frame: number) => formatTimelineFrame(frame, timebase);
  return { start: format(start), end: format(end) };
};

// Only buttons near the view are drawn (and the selected one, which may be
// trimmed or focused from off screen).
const isNear = (range: FrameRange, window: FrameRange) => {
  return range.end >= window.start && range.start <= window.end;
};

const TrackOverlays: FC<TrackOverlaysProps> = ({
  totalFrames,
  timebase,
  selection,
  regionTrim,
  cutEditing,
  onEdit,
  overlayWindow,
  tabStopKey,
}) => {
  const { sequence, draft: cutDraft } = cutEditing;
  const isDrawn = (range: FrameRange, key: string) => {
    return key === selection.key || isNear(range, overlayWindow);
  };
  const { shownRegions, draft: trimDraft } = regionTrim;
  if (sequence.isCut) {
    return sequence.clips.map((clip, index) => {
      if (!isDrawn(sequenceRange(clip), `cut-${index}`)) return null;
      return (
        <CutClipOverlay
          key={index}
          clip={clip}
          index={index}
          timelineFrames={sequence.totalFrames}
          label={formatFrameRange(sequenceRange(clip), timebase)}
          edgeTimecodes={edgeTimecodes(clip, timebase)}
          isSelected={selection.cutIndex === index}
          isTabStop={tabStopKey === `cut-${index}`}
          draggingEdge={cutDraft?.index === index ? cutDraft.edge : null}
          onSelect={(index) => selection.select({ kind: "cut", index })}
          onTrimPreview={cutEditing.preview}
          onTrimRelease={cutEditing.commit}
          onTrimStep={cutEditing.step}
        />
      );
    });
  }
  return (
    <>
      {findClips(shownRegions, totalFrames).map((clip, index) => {
        if (!isDrawn(clip, `clip-${clip.start}`)) return null;
        return (
          <ClipOverlay
            key={clip.start}
            clip={clip}
            index={index}
            totalFrames={totalFrames}
            label={formatFrameRange(clip, timebase)}
            isSelected={selection.clip?.start === clip.start}
            isTabStop={tabStopKey === `clip-${clip.start}`}
            onSelect={(picked) => selection.select({ kind: "clip", ...picked })}
          />
        );
      })}
      {shownRegions.map((region, index) => {
        if (!isDrawn(region, region.id)) return null;
        return (
          <RegionOverlay
            key={region.id}
            region={region}
            index={index}
            totalFrames={totalFrames}
            timebase={timebase}
            isSelected={region.id === selection.region?.id}
            isTabStop={tabStopKey === region.id}
            draggingEdge={trimDraft?.id === region.id ? trimDraft.edge : null}
            onSelect={(id) => selection.select({ kind: "silence", id })}
            onTrimPreview={regionTrim.preview}
            onTrimRelease={regionTrim.commit}
            onTrim={(request) => onEdit({ type: "trimRegion", ...request })}
          />
        );
      })}
    </>
  );
};

export default TrackOverlays;
