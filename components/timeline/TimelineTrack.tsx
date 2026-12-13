"use client";

import { useMemo, useRef } from "react";

import type { FC, MouseEvent, ReactNode, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedAudio } from "@/lib/media/uploadMedia";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";
import buildSequence from "@/lib/timeline/buildSequence";
import findSnapEdges from "@/lib/timeline/findSnapEdges";
import findSounds from "@/lib/timeline/findSounds";
import getOverlayWindow from "@/lib/timeline/getOverlayWindow";
import listTrackItems from "@/lib/timeline/listTrackItems";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import widenView from "@/lib/timeline/widenView";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

import DeleteButton from "./DeleteButton";
import describeSelection from "./describeSelection";
import EditControls from "./EditControls";
import HoverPlayhead from "./HoverPlayhead";
import LaneLabels from "./LaneLabels";
import rulerHeight from "./painting/rulerHeight";
import RulerCanvas from "./RulerCanvas";
import SelectionLabel from "./SelectionLabel";
import SnappingToggle from "./SnappingToggle";
import TimelineCanvas from "./TimelineCanvas";
import TimelineHeading from "./TimelineHeading";
import TimelinePlayhead from "./TimelinePlayhead";
import TimelineToolbar from "./TimelineToolbar";
import TrackOverlays from "./TrackOverlays";
import useDrawRegion from "./useDrawRegion";
import usePlayheadEdits from "./usePlayheadEdits";
import useRegionTrimDraft from "./useRegionTrimDraft";
import useRulerScrub from "./useRulerScrub";
import useSelectionActions from "./useSelectionActions";
import useSnapping from "./useSnapping";
import useTimelineSelection from "./useTimelineSelection";
import useTimelineShortcuts from "./useTimelineShortcuts";
import useTimelineZoom from "./useTimelineZoom";
import useTrackTabbing from "./useTrackTabbing";
import ZoomControls from "./ZoomControls";

type TimelineTrackProps = {
  mediaId: string;
  lanes: readonly (readonly PeakLevel[])[];
  silences: readonly FrameRange[] | null;
  regions: readonly Region[];
  timebase: PlaybackTimebase;
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  audio: UploadedAudio;
  onSeek: (seconds: number) => void;
  onEdit: (action: TimelineAction) => void;
  meter: ReactNode;
};

// Tall enough that a waveform reads as a waveform on a phone, two lanes
// for stereo, not a squiggly line.
const laneMinHeight = 64;
// A one-finger drag on the ruler moves the playhead; the track scrolls.
const rulerClassName = "absolute inset-x-0 top-0 h-[32px] cursor-pointer touch-none";
// Fitted, nothing scrolls, so a trim handle on the file's first or last
// frame bleeds past the track's edge. Zoomed in, the track scrolls, so the
// content clips it instead: a handle sticking out must never widen the
// scroll or rescale the ruler.
const fittedClassName = "absolute inset-0 touch-pan-x overflow-visible";
const zoomedClassName = "absolute inset-0 touch-pan-x overflow-x-auto overflow-y-hidden";
// Clips the playhead's line and marker at the ends, so at the last frame
// they can't widen the scroll area and add a scrollbar.
// Above a selected silence or sound (z-10), so the playhead's grab strip
// wins there, and below trim handles (z-20), which win at a shared edge.
const playheadClipClassName = "pointer-events-none absolute inset-0 z-[15] overflow-hidden";
// Beside the ruler and lanes; its bars start where the lanes do, below the
// ruler, with the peak numbers in the ruler's band.
// The meter's edge sits as far from the track as the panel's own edge: the
// panel's padding, 16 px or 12 px on phones.
const trackRowClassName = "flex min-h-0 flex-1 gap-4 max-sm:gap-3";
const meterClassName = "shrink-0 border-l border-border pt-[10px]";

const TimelineTrack: FC<TimelineTrackProps> = ({
  mediaId,
  lanes,
  silences,
  regions,
  timebase,
  totalFrames,
  mediaRef,
  isPlaying,
  audio,
  onSeek,
  onEdit,
  meter,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { settings } = usePlaybackSettings();
  const { rate } = timebase;
  const framesPerSecond = toFramesPerSecond(rate);

  // The timeline shows the whole file: its sequence maps every frame to
  // itself.
  const sequence = useMemo(() => {
    return buildSequence(null, totalFrames);
  }, [totalFrames]);
  // Where the frame on screen starts, as a share of the file, for zooming
  // from the keys around the playhead.
  const readPlayheadFraction = () => {
    const media = mediaRef.current;
    if (!media || totalFrames <= 0) return null;
    return frameAtSeconds(media.currentTime, rate) / totalFrames;
  };
  const zoom = useTimelineZoom(
    scrollRef,
    sequence.totalFrames,
    readPlayheadFraction,
  );
  const snapTo = useSnapping(scrollRef, sequence.totalFrames);
  const regionTrim = useRegionTrimDraft({
    regions,
    totalFrames,
    mediaRef,
    framesPerSecond,
    snapTo,
    onEdit,
  });
  const { shownRegions } = regionTrim;
  const selection = useTimelineSelection({
    shownRegions,
    regions,
    totalFrames,
  });
  const actions = useSelectionActions(selection, onEdit);
  useDrawRegion({
    scrollRef,
    regions,
    totalFrames,
    snap: regionTrim.snap,
    previewDraw: regionTrim.previewDraw,
    onEdit,
    onSelect: selection.select,
  });
  const playheadEdits = usePlayheadEdits({
    mediaRef,
    rate,
    regions: shownRegions,
    onEdit,
    onSelect: selection.select,
  });
  useTimelineShortcuts({
    selection,
    regions: shownRegions,
    totalFrames,
    onEdit,
    deleteSelected: actions.deleteSelected,
    split: playheadEdits.blade,
    zoom,
  });
  // While drawing, the sound stays whole under the drawn silence, so its
  // button isn't rebuilt on every move.
  const soundRegions = regionTrim.drawDraft ? regions : shownRegions;
  const sounds = findSounds(soundRegions, totalFrames);
  const summary = describeSelection({
    selection,
    regions: shownRegions,
    sounds,
    timebase,
  });
  const items = listTrackItems(shownRegions, sounds);
  const firstInView = items.find((item) => item.end >= zoom.view.firstFrame);
  const handleTab = useTrackTabbing({
    items,
    selection,
    scrollRef,
    timelineFrames: sequence.totalFrames,
  });
  const rulerHandlers = useRulerScrub({
    sequence,
    snapEdges: findSnapEdges(shownRegions),
    snapTo,
    rate,
    onSeek,
  });

  // A click on the track moves the playhead there too, snapped like the
  // ruler, so Split and Add act where you clicked. Keyboard clicks (no
  // pointer) and trim handles leave it.
  const seekToClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.detail === 0) return;
    const { target } = event;
    if (target instanceof Element && target.closest("[role='slider']")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width <= 0) return;
    const fraction = (event.clientX - bounds.left) / bounds.width;
    const clamped = Math.min(Math.max(fraction, 0), 1);
    const edges = findSnapEdges(shownRegions);
    const frame = snapTo(clamped * sequence.totalFrames, edges, event.shiftKey);
    const source = sequenceToSource(sequence, Math.floor(frame));
    onSeek(frameMiddleSeconds(source, rate));
  };

  const isZoomed = zoom.zoom > 1;

  return (
    <div
      className="flex size-full flex-col gap-1"
      onKeyDown={(event) => handleTab(event) || actions.handleKeyDown(event)}
    >
      <TimelineToolbar
        heading={<TimelineHeading audio={audio} />}
        selection={summary && <SelectionLabel {...summary} />}
        tools={
          <>
            <DeleteButton summary={summary} onDelete={actions.deleteSelected} />
            <EditControls
              mediaRef={mediaRef}
              isPlaying={isPlaying}
              rate={rate}
              regions={shownRegions}
              totalFrames={sequence.totalFrames}
              onSplit={playheadEdits.split}
              onAdd={playheadEdits.add}
            />
            <SnappingToggle />
            <ZoomControls
              canZoomIn={zoom.canZoomIn}
              canZoomOut={zoom.canZoomOut}
              onZoomIn={zoom.zoomIn}
              onZoomOut={zoom.zoomOut}
              onZoomToFit={zoom.zoomToFit}
            />
          </>
        }
      />
      <div className={trackRowClassName}>
        <div
          className="relative min-w-0 flex-1"
          style={{ minHeight: rulerHeight + lanes.length * laneMinHeight }}
        >
          <RulerCanvas
            scrollRef={scrollRef}
            totalFrames={sequence.totalFrames}
            timebase={timebase}
          />
          <LaneLabels laneCount={lanes.length} />
          <div
            ref={scrollRef}
            data-timeline-scroller
            className={isZoomed ? zoomedClassName : fittedClassName}
            {...zoom.pinchHandlers}
          >
            <div
              data-track-content
              className={`relative h-full ${isZoomed ? "overflow-x-clip" : ""}`}
              style={{ width: `${zoom.zoom * 100}%` }}
              onClick={seekToClick}
            >
              <TimelineCanvas
                mediaId={mediaId}
                lanes={lanes}
                silences={silences && shownRegions}
                timebase={timebase}
                sequence={sequence}
                view={widenView(zoom.view, sequence.totalFrames)}
              />
              <TrackOverlays
                totalFrames={totalFrames}
                sounds={sounds}
                timebase={timebase}
                selection={selection}
                regionTrim={regionTrim}
                onEdit={onEdit}
                overlayWindow={getOverlayWindow(zoom.view)}
                tabStopKey={selection.key ?? firstInView?.key ?? null}
              />
              <div
                aria-hidden
                data-keeps-selection
                className={rulerClassName}
                {...rulerHandlers}
              />
              <div className={playheadClipClassName}>
                {settings.hoverPlayhead && (
                  <HoverPlayhead
                    scrollRef={scrollRef}
                    totalFrames={sequence.totalFrames}
                    timebase={timebase}
                  />
                )}
                <TimelinePlayhead
                  mediaRef={mediaRef}
                  isPlaying={isPlaying}
                  sequence={sequence}
                  rate={rate}
                  scrollRef={scrollRef}
                  contentWidth={zoom.contentWidth}
                  followMode={settings.follow}
                  grabHandlers={rulerHandlers}
                />
              </div>
            </div>
          </div>
        </div>
        {meter && <div className={meterClassName}>{meter}</div>}
      </div>
    </div>
  );
};

export default TimelineTrack;
