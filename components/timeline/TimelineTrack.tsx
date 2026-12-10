"use client";

import {   useRef } from "react";

import type { FC, ReactNode, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedAudio } from "@/lib/media/uploadMedia";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";
import findClips from "@/lib/timeline/findClips";
import findSnapEdges from "@/lib/timeline/findSnapEdges";
import getOverlayWindow from "@/lib/timeline/getOverlayWindow";
import getRippleState from "@/lib/timeline/getRippleState";
import listTrackItems from "@/lib/timeline/listTrackItems";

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
import useCutEditing from "./useCutEditing";
import useRegionTrimDraft from "./useRegionTrimDraft";
import useRulerScrub from "./useRulerScrub";
import useSelectionActions from "./useSelectionActions";
import useSnapping from "./useSnapping";
import useSplitAtPlayhead from "./useSplitAtPlayhead";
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
  cuts: readonly FrameRange[] | null;
  splits: readonly number[];
  sequenceMode: SequenceMode;
  onSequenceModeChange: (mode: SequenceMode) => void;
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
const rulerClassName = "absolute inset-x-0 top-0 h-[32px] cursor-pointer";
const scrollClassName = "absolute inset-0 touch-pan-x overflow-x-auto overflow-y-hidden";
// Clips the playhead's line and marker at the ends, so at the last frame
// they can't widen the scroll area and add a scrollbar.
const playheadClipClassName = "pointer-events-none absolute inset-0 overflow-hidden";
// Beside the ruler and lanes; its bars start where the lanes do, below the
// ruler, with the peak numbers in the ruler's band.
const meterClassName = "shrink-0 border-l border-border pt-[10px]";

const TimelineTrack: FC<TimelineTrackProps> = ({
  mediaId,
  lanes,
  silences,
  regions,
  cuts,
  splits,
  sequenceMode,
  onSequenceModeChange,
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

  const cutEditing = useCutEditing({
    cuts,
    mode: sequenceMode,
    totalFrames,
    onEdit,
  });
  const { sequence } = cutEditing;
  const zoom = useTimelineZoom(scrollRef, sequence.totalFrames);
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
  const selection = useTimelineSelection(shownRegions, sequence);
  const actions = useSelectionActions(selection, onEdit);
  const split = useSplitAtPlayhead({ mediaRef, rate, onEdit });
  useTimelineShortcuts({
    selection,
    cutEditing,
    onEdit,
    deleteSelected: actions.deleteSelected,
    split,
    zoom,
  });
  const summary = describeSelection({
    selection,
    regions: shownRegions,
    sequence,
    timebase,
  });
  const clips = findClips(shownRegions, totalFrames, splits);
  const items = listTrackItems(sequence, shownRegions, clips);
  const firstInView = items.find((item) => item.end >= zoom.view.firstFrame);
  const handleTab = useTrackTabbing({
    items,
    selection,
    scrollRef,
    timelineFrames: sequence.totalFrames,
  });
  const rulerHandlers = useRulerScrub({
    sequence,
    snapEdges: findSnapEdges(sequence, shownRegions),
    snapTo,
    rate,
    onSeek,
  });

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
              onSplit={split}
              ripple={getRippleState(regions, totalFrames, sequence.isCut)}
              onRipple={() => onEdit({ type: "rippleDelete" })}
              sequenceMode={sequenceMode}
              onSequenceModeChange={onSequenceModeChange}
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
      <div className="flex min-h-0 flex-1 gap-2">
        <div
          className="relative min-w-0 flex-1"
          style={{ minHeight: rulerHeight + lanes.length * laneMinHeight }}
        >
          <TimelineCanvas
            mediaId={mediaId}
            lanes={lanes}
            silences={silences}
            timebase={timebase}
            sequence={sequence}
            sourceFrames={totalFrames}
            view={zoom.view}
          />
          <RulerCanvas
            scrollRef={scrollRef}
            totalFrames={sequence.totalFrames}
            timebase={timebase}
          />
          <LaneLabels laneCount={lanes.length} />
          <div
            ref={scrollRef}
            data-timeline-scroller
            className={scrollClassName}
            {...zoom.pinchHandlers}
          >
            <div
              className="relative h-full"
              style={{ width: `${zoom.zoom * 100}%` }}
            >
              <TrackOverlays
                totalFrames={totalFrames}
                clips={clips}
                timebase={timebase}
                selection={selection}
                regionTrim={regionTrim}
                cutEditing={cutEditing}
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
