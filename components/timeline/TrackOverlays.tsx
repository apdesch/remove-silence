import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { RegionTrimState } from "./useRegionTrimDraft";
import type { TimelineSelection } from "./useTimelineSelection";

import formatFrameRange from "@/lib/format/formatFrameRange";

import RegionOverlay from "./RegionOverlay";
import SoundOverlay from "./SoundOverlay";

type TrackOverlaysProps = {
  totalFrames: number;
  sounds: readonly FrameRange[];
  timebase: PlaybackTimebase;
  selection: TimelineSelection;
  regionTrim: RegionTrimState;
  onEdit: (action: TimelineAction) => void;
  overlayWindow: FrameRange;
  tabStopKey: string | null;
};

// Only buttons near the view are drawn (and the selected one, which may be
// trimmed or focused from off screen).
const isNear = (range: FrameRange, window: FrameRange) => {
  return range.end >= window.start && range.start <= window.end;
};

const TrackOverlays: FC<TrackOverlaysProps> = ({
  totalFrames,
  sounds,
  timebase,
  selection,
  regionTrim,
  onEdit,
  overlayWindow,
  tabStopKey,
}) => {
  const isDrawn = (range: FrameRange, key: string) => {
    return key === selection.key || isNear(range, overlayWindow);
  };
  const { shownRegions, draft: trimDraft } = regionTrim;
  return (
    <>
      {sounds.map((sound, index) => {
        if (!isDrawn(sound, `sound-${sound.start}`)) return null;
        return (
          <SoundOverlay
            key={sound.start}
            sound={sound}
            index={index}
            totalFrames={totalFrames}
            label={formatFrameRange(sound, timebase)}
            isSelected={selection.sound?.start === sound.start}
            isTabStop={tabStopKey === `sound-${sound.start}`}
            onSelect={(picked) => {
              selection.select({ kind: "sound", ...picked });
            }}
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
