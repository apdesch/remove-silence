import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SoundEdgeMove } from "@/lib/timeline/edits/moveSoundEdge";
import type { TrimSoundAction } from "@/lib/timeline/edits/trimSound";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { RegionTrimState } from "./useRegionTrimDraft";
import type { TimelineSelection } from "./useTimelineSelection";

import formatFrameRange from "@/lib/format/formatFrameRange";
import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import findSoundTrimSelection from "@/lib/timeline/findSoundTrimSelection";

import RegionOverlay from "./RegionOverlay";
import SoundHandles from "./SoundHandles";
import SoundOverlay from "./SoundOverlay";

// While drawing, a cover over the track keeps the pointer from hovering
// the silence whose edge it drags, which would flash its tint.
const drawCoverClassName = "absolute inset-x-0 top-[32px] bottom-0 z-30 cursor-ew-resize";
const drawTimecodeClassName = "pointer-events-none absolute -top-6 -translate-x-1/2 rounded bg-foreground px-1 font-mono text-[10px] whitespace-nowrap text-background tabular-nums";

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
  const { shownRegions, draft: trimDraft, soundDraft, drawDraft } = regionTrim;
  const drawnEdge = drawDraft?.edge === "start"
    ? drawDraft.range.start
    : drawDraft?.range.end ?? 0;
  const selectedSound = selection.sound;
  const shownSound = selectedSound && regionTrim.showSound(selectedSound);
  const soundIndex = sounds.findIndex((sound) => {
    return selectedSound?.start === sound.start;
  });
  const trimSound = (request: SoundEdgeMove) => {
    const action: TrimSoundAction = { type: "trimSound", ...request };
    onEdit(action);
    const picked = findSoundTrimSelection(shownRegions, action, totalFrames);
    if (picked) selection.select(picked);
  };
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
            isSelected={shownSound?.start === sound.start}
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
      {drawDraft && (
        <div className={drawCoverClassName}>
          <span
            className={drawTimecodeClassName}
            style={{ left: `${(drawnEdge / totalFrames) * 100}%` }}
          >
            {formatTimelineFrame(drawnEdge, timebase)}
          </span>
        </div>
      )}
      {selectedSound && shownSound && !regionTrim.drawDraft && (
        <SoundHandles
          sound={selectedSound}
          shown={shownSound}
          index={Math.max(soundIndex, 0)}
          totalFrames={totalFrames}
          timebase={timebase}
          draggingEdge={soundDraft ? soundDraft.edge : null}
          onTrimPreview={regionTrim.previewSound}
          onTrimRelease={() => regionTrim.commitSound(selection.select)}
          onTrim={trimSound}
        />
      )}
    </>
  );
};

export default TrackOverlays;
