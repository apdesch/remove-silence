"use client";

import {
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Magnet, Maximize2, Scissors, ZoomIn, ZoomOut } from "lucide-react";
import type { Ranges } from "@/components/analysis/useAnalysis";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import getPointerFraction from "@/components/ui/getPointerFraction";
import IconButton from "@/components/ui/IconButton";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import formatTimecode from "@/lib/format/formatTimecode";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type {
  SequenceClip,
  SequenceMode,
} from "@/lib/timeline/buildSequence";
import computeKeptRanges from "@/lib/timeline/computeKeptRanges";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import findClips from "@/lib/timeline/findClips";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import snapFrame from "@/lib/timeline/snapFrame";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import trimRegion from "@/lib/timeline/trimRegion";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import ClipOverlay from "./ClipOverlay";
import CutClipOverlay from "./CutClipOverlay";
import HoverPlayhead from "./HoverPlayhead";
import RegionOverlay, { type TrimRequest } from "./RegionOverlay";
import SelectionBar from "./SelectionBar";
import TimelineCanvas from "./TimelineCanvas";
import TimelinePlayhead from "./TimelinePlayhead";
import useClearOnOutsidePress from "./useClearOnOutsidePress";
import useCutEditing from "./useCutEditing";
import useTimelineZoom from "./useTimelineZoom";

type Selection =
  | { kind: "silence"; id: string }
  | { kind: "clip"; start: number; end: number }
  | { kind: "cut"; index: number }
  | null;
type TimelineTrackProps = {
  lanes: readonly (readonly PeakLevel[])[];
  ranges: Ranges;
  regions: readonly Region[];
  cuts: readonly FrameRange[] | null;
  sequenceMode: SequenceMode;
  onSequenceModeChange: (mode: SequenceMode) => void;
  timebase: PlaybackTimebase;
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  trackLabel: ReactNode;
  onSeek: (seconds: number) => void;
  onEdit: (action: TimelineAction) => void;
};

const rulerClassName = "absolute inset-x-0 top-0 h-[22px] cursor-pointer";
const scrollClassName = "absolute inset-0 touch-pan-x overflow-x-auto overflow-y-hidden";
// Clips the playhead's line and marker at the ends, so at the last frame
// they can't widen the scroll area and add a scrollbar.
const playheadClipClassName = "pointer-events-none absolute inset-0 overflow-hidden";

// Snapping reaches this far at every zoom level.
const snapPixels = 8;

const leaveGapsClassName = "flex h-8 items-center gap-2 px-2 text-sm whitespace-nowrap text-muted-foreground pointer-coarse:h-11";

const formatRange = (range: FrameRange, timebase: PlaybackTimebase) => {
  const options = { dropFrame: timebase.isDropFrame };
  const format = (frame: number) => {
    return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
  };
  return `${format(range.start)} – ${format(range.end)}`;
};

const sequenceRange = (clip: SequenceClip): FrameRange => {
  const length = clip.sourceEnd - clip.sourceStart;
  return { start: clip.sequenceStart, end: clip.sequenceStart + length };
};

const formatSequenceClip = (clip: SequenceClip, timebase: PlaybackTimebase) => {
  return formatRange(sequenceRange(clip), timebase);
};

const clipEdgeTimecodes = (clip: SequenceClip, timebase: PlaybackTimebase) => {
  const { start, end } = sequenceRange(clip);
  const options = { dropFrame: timebase.isDropFrame };
  const format = (frame: number) => {
    return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
  };
  return { start: format(start), end: format(end) };
};

const TimelineTrack: FC<TimelineTrackProps> = ({
  lanes,
  ranges,
  regions,
  cuts,
  sequenceMode,
  onSequenceModeChange,
  timebase,
  totalFrames,
  mediaRef,
  isPlaying,
  trackLabel,
  onSeek,
  onEdit,
}) => {
  const [selection, setSelection] = useState<Selection>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [trimDraft, setTrimDraft] = useState<TrimRequest | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mode = sequenceMode;
  const cutEditing = useCutEditing({
    cuts,
    mode,
    totalFrames,
    onEdit,
  });
  const { sequence } = cutEditing;
  const timelineFrames = sequence.totalFrames;
  const zoom = useTimelineZoom(scrollRef, timelineFrames);
  const framesPerSecond = timebase.rate.numerator / timebase.rate.denominator;
  const { settings, saveSettings } = usePlaybackSettings();

  // While a handle is dragged, the regions are drawn with the trim applied
  // through the same clamp the commit uses, so the preview never overlaps.
  const shownRegions = trimDraft
    ? trimRegion(
        regions,
        trimDraft.id,
        trimDraft.edge,
        trimDraft.frame,
        totalFrames,
      )
    : regions;
  const clips = findClips(shownRegions, totalFrames);
  const selectedRegion = shownRegions.find((region) => {
    return selection?.kind === "silence" && region.id === selection.id;
  });
  const selectedClip = selection?.kind === "clip" ? selection : null;
  const selectedCut = selection?.kind === "cut" ? selection.index : null;
  const selectedCutClip = sequence.clips[selectedCut ?? -1];
  const hasRemovals = regions.some((region) => region.state === "remove");
  const leavesNothing = computeKeptRanges(regions, totalFrames).length === 0;
  const canRipple = !sequence.isCut && hasRemovals && !leavesNothing;
  const rippleLabel = hasRemovals && leavesNothing
    ? "Ripple delete (nothing would be left)"
    : "Ripple delete";
  useClearOnOutsidePress(selection !== null, () => setSelection(null));

  const snapTolerance = () => {
    const contentWidth = scrollRef.current?.scrollWidth ?? 0;
    if (contentWidth <= 0) return 0;
    return snapPixels / (contentWidth / timelineFrames);
  };

  const snapTo = (frame: number, targets: number[], isSnapOff: boolean) => {
    if (!settings.snapping || isSnapOff) return frame;
    return snapFrame(frame, targets, snapTolerance());
  };

  // A trim handle snaps to the playhead; its neighbours are hard stops.
  const previewTrim = (request: TrimRequest, isSnapOff: boolean) => {
    const playheadSeconds = mediaRef.current?.currentTime ?? 0;
    const playheadFrame = Math.round(playheadSeconds * framesPerSecond);
    const frame = snapTo(request.frame, [playheadFrame], isSnapOff);
    setTrimDraft({ ...request, frame });
  };

  const commitTrim = () => {
    if (trimDraft) onEdit({ type: "trimRegion", ...trimDraft });
    setTrimDraft(null);
  };

  const toggleKeep = () => {
    if (selectedRegion) onEdit({ type: "toggleKeep", id: selectedRegion.id });
  };

  const deleteSelected = () => {
    if (selectedRegion) onEdit({ type: "deleteRegion", id: selectedRegion.id });
    if (selectedClip) onEdit({ type: "removeClip", ...selectedClip });
    if (selectedCut !== null) onEdit({ type: "removeCut", index: selectedCut });
    setSelection(null);
  };

  // Snap targets in sequence frames: silence edges, or clip edges after a
  // cut.
  const snapEdges = () => {
    const regionEdges = (region: Region) => [region.start, region.end];
    if (!sequence.isCut) return shownRegions.flatMap(regionEdges);
    return sequence.clips.flatMap((clip) => {
      const range = sequenceRange(clip);
      return [range.start, range.end];
    });
  };

  // The playhead snaps to edges; ⇧ ignores snapping for the drag.
  const seekToPointer = (event: PointerEvent<HTMLDivElement>) => {
    const frame = getPointerFraction(event) * timelineFrames;
    const snapped = snapTo(frame, snapEdges(), event.shiftKey);
    const source = sequenceToSource(sequence, Math.floor(snapped));
    onSeek(frameMiddleSeconds(source, timebase.rate));
  };

  const handleRulerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsScrubbing(true);
    seekToPointer(event);
  };

  // Local keys while the timeline has focus; the app-wide shortcut handler
  // arrives in Sprint 4.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isDelete = event.key === "Delete" || event.key === "Backspace";
    if (event.key === "Escape") return setSelection(null);
    if (isDelete && selection) return deleteSelected();
    if (event.key.toLowerCase() === "t") toggleKeep();
  };

  const cutBar = selectedCutClip && selectedCut !== null && (
    <SelectionBar
      name={`Clip ${selectedCut + 1}`}
      range={formatSequenceClip(selectedCutClip, timebase)}
      keepState={null}
      onToggleKeep={toggleKeep}
      onDelete={deleteSelected}
      deleteLabel="Delete clip"
      deleteBlockedReason={
        sequence.clips.length === 1 ? "A cut keeps at least one clip." : null
      }
    />
  );

  const selectionBar = selectedRegion ? (
    <SelectionBar
      name={`Silence ${shownRegions.indexOf(selectedRegion) + 1}`}
      range={formatRange(selectedRegion, timebase)}
      keepState={selectedRegion.state}
      onToggleKeep={toggleKeep}
      onDelete={deleteSelected}
      deleteLabel="Delete marker"
      deleteBlockedReason={null}
    />
  ) : (
    selectedClip && (
      <SelectionBar
        name="Clip"
        range={formatRange(selectedClip, timebase)}
        keepState={null}
        onToggleKeep={toggleKeep}
        onDelete={deleteSelected}
        deleteLabel="Delete clip"
        deleteBlockedReason={null}
      />
    )
  );

  return (
    <div
      className="flex size-full min-h-40 flex-col gap-1"
      onKeyDown={handleKeyDown}
    >
      <div className="flex flex-wrap items-center gap-2">
        {trackLabel}
        <span data-keeps-selection className="contents">
          {selectionBar}
          {cutBar}
        </span>
        <span className="flex-1" />
        <span
          data-keeps-selection
          className="flex items-center gap-1"
        >
          <IconButton
            label={rippleLabel}
            onClick={() => onEdit({ type: "rippleDelete" })}
            disabled={!canRipple}
          >
            <Scissors className="size-4" />
          </IconButton>
          <label className={leaveGapsClassName}>
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={sequenceMode === "gaps"}
              onChange={(event) => {
                onSequenceModeChange(event.target.checked ? "gaps" : "ripple");
              }}
            />
            Leave gaps
          </label>
          <IconButton
            label="Snapping"
            aria-pressed={settings.snapping}
            onClick={() => {
              saveSettings({ ...settings, snapping: !settings.snapping });
            }}
          >
            <Magnet className="size-4" />
          </IconButton>
          <IconButton
            label="Zoom out"
            onClick={zoom.zoomOut}
            disabled={!zoom.canZoomOut}
          >
            <ZoomOut className="size-4" />
          </IconButton>
          <IconButton
            label="Zoom in"
            onClick={zoom.zoomIn}
            disabled={!zoom.canZoomIn}
          >
            <ZoomIn className="size-4" />
          </IconButton>
          <IconButton
            label="Zoom to fit"
            onClick={zoom.zoomToFit}
            disabled={!zoom.canZoomOut}
          >
            <Maximize2 className="size-4" />
          </IconButton>
        </span>
      </div>
      <div className="relative min-h-0 flex-1">
        <TimelineCanvas
          lanes={lanes}
          ranges={ranges}
          timebase={timebase}
          sequence={sequence}
          sourceFrames={totalFrames}
          view={zoom.view}
        />
        <div
          ref={scrollRef}
          data-keeps-selection
          className={scrollClassName}
          {...zoom.pinchHandlers}
        >
          <div
            className="relative h-full"
            style={{ width: `${zoom.zoom * 100}%` }}
          >
            {!sequence.isCut && clips.map((clip, index) => (
              <ClipOverlay
                key={clip.start}
                clip={clip}
                index={index}
                totalFrames={totalFrames}
                label={formatRange(clip, timebase)}
                isSelected={selectedClip?.start === clip.start}
                onSelect={(picked) => setSelection({ kind: "clip", ...picked })}
              />
            ))}
            {!sequence.isCut && shownRegions.map((region, index) => (
              <RegionOverlay
                key={region.id}
                region={region}
                index={index}
                totalFrames={totalFrames}
                timebase={timebase}
                isSelected={region.id === selectedRegion?.id}
                draggingEdge={
                  trimDraft?.id === region.id ? trimDraft.edge : null
                }
                onSelect={(id) => setSelection({ kind: "silence", id })}
                onTrimPreview={previewTrim}
                onTrimRelease={commitTrim}
                onTrim={(request) => onEdit({ type: "trimRegion", ...request })}
              />
            ))}
            {sequence.isCut && sequence.clips.map((clip, index) => (
              <CutClipOverlay
                key={index}
                clip={clip}
                index={index}
                timelineFrames={timelineFrames}
                label={formatSequenceClip(clip, timebase)}
                edgeTimecodes={clipEdgeTimecodes(clip, timebase)}
                isSelected={selectedCut === index}
                draggingEdge={
                  cutEditing.draft?.index === index
                    ? cutEditing.draft.edge
                    : null
                }
                onSelect={(index) => setSelection({ kind: "cut", index })}
                onTrimPreview={cutEditing.preview}
                onTrimRelease={cutEditing.commit}
                onTrimStep={cutEditing.step}
              />
            ))}
            <div
              aria-hidden
              className={rulerClassName}
              onPointerDown={handleRulerDown}
              onPointerMove={(event) => isScrubbing && seekToPointer(event)}
              onPointerUp={() => setIsScrubbing(false)}
              onPointerCancel={() => setIsScrubbing(false)}
            />
            <div className={playheadClipClassName}>
              {settings.hoverPlayhead && (
                <HoverPlayhead
                  scrollRef={scrollRef}
                  totalFrames={timelineFrames}
                  timebase={timebase}
                />
              )}
              <TimelinePlayhead
                mediaRef={mediaRef}
                isPlaying={isPlaying}
                sequence={sequence}
                framesPerSecond={framesPerSecond}
                scrollRef={scrollRef}
                followMode={settings.follow}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineTrack;
