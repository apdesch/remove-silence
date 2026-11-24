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
import { Magnet, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import type { Ranges } from "@/components/analysis/useAnalysis";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import getPointerFraction from "@/components/ui/getPointerFraction";
import IconButton from "@/components/ui/IconButton";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import formatTimecode from "@/lib/format/formatTimecode";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import findClips from "@/lib/timeline/findClips";
import snapFrame from "@/lib/timeline/snapFrame";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import trimRegion from "@/lib/timeline/trimRegion";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import ClipOverlay from "./ClipOverlay";
import HoverPlayhead from "./HoverPlayhead";
import RegionOverlay, { type TrimRequest } from "./RegionOverlay";
import SelectionBar from "./SelectionBar";
import TimelineCanvas from "./TimelineCanvas";
import TimelinePlayhead from "./TimelinePlayhead";
import useClearOnOutsidePress from "./useClearOnOutsidePress";
import useTimelineZoom from "./useTimelineZoom";

type Selection =
  | { kind: "silence"; id: string }
  | { kind: "clip"; start: number; end: number }
  | null;
type TimelineTrackProps = {
  lanes: readonly (readonly PeakLevel[])[];
  ranges: Ranges;
  regions: readonly Region[];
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

const formatRange = (range: FrameRange, timebase: PlaybackTimebase) => {
  const options = { dropFrame: timebase.isDropFrame };
  const format = (frame: number) => {
    return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
  };
  return `${format(range.start)} – ${format(range.end)}`;
};

const TimelineTrack: FC<TimelineTrackProps> = ({
  lanes,
  ranges,
  regions,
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
  const zoom = useTimelineZoom(scrollRef, totalFrames);
  const framesPerSecond = timebase.rate.numerator / timebase.rate.denominator;
  const durationSeconds = totalFrames / framesPerSecond;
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
  useClearOnOutsidePress(selection !== null, () => setSelection(null));

  const snapTolerance = () => {
    const contentWidth = scrollRef.current?.scrollWidth ?? 0;
    if (contentWidth <= 0) return 0;
    return snapPixels / (contentWidth / totalFrames);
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
    setSelection(null);
  };

  // The playhead snaps to silence edges; ⇧ ignores snapping for the drag.
  const seekToPointer = (event: PointerEvent<HTMLDivElement>) => {
    const frame = getPointerFraction(event) * totalFrames;
    const edges = shownRegions.flatMap((region) => [region.start, region.end]);
    const snapped = snapTo(frame, edges, event.shiftKey);
    onSeek(frameMiddleSeconds(Math.floor(snapped), timebase.rate));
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

  const selectionBar = selectedRegion ? (
    <SelectionBar
      name={`Silence ${shownRegions.indexOf(selectedRegion) + 1}`}
      range={formatRange(selectedRegion, timebase)}
      keepState={selectedRegion.state}
      onToggleKeep={toggleKeep}
      onDelete={deleteSelected}
      deleteLabel="Delete marker"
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
        </span>
        <span className="flex-1" />
        <span
          data-keeps-selection
          className="flex items-center gap-1 max-sm:hidden"
        >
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
          totalFrames={totalFrames}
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
            {clips.map((clip, index) => (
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
            {shownRegions.map((region, index) => (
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
                  totalFrames={totalFrames}
                  timebase={timebase}
                />
              )}
              <TimelinePlayhead
                mediaRef={mediaRef}
                isPlaying={isPlaying}
                durationSeconds={durationSeconds}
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
