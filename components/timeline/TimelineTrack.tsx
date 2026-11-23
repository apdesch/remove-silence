"use client";

import {
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import type { Ranges } from "@/components/analysis/useAnalysis";
import IconButton from "@/components/ui/IconButton";
import getPointerFraction from "@/components/ui/getPointerFraction";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import RegionOverlay from "./RegionOverlay";
import TimelineCanvas from "./TimelineCanvas";
import TimelinePlayhead from "./TimelinePlayhead";
import useTimelineZoom from "./useTimelineZoom";

type TimelineTrackProps = {
  peaks: readonly PeakLevel[];
  ranges: Ranges;
  regions: readonly Region[];
  timebase: PlaybackTimebase;
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  onSeek: (seconds: number) => void;
};

const rulerClassName = "absolute inset-x-0 top-0 h-[22px] cursor-pointer";
const scrollClassName = "absolute inset-0 touch-pan-x overflow-x-auto overflow-y-hidden";

const TimelineTrack: FC<TimelineTrackProps> = ({
  peaks,
  ranges,
  regions,
  timebase,
  totalFrames,
  mediaRef,
  isPlaying,
  onSeek,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const zoom = useTimelineZoom(scrollRef, totalFrames);
  const framesPerSecond = timebase.rate.numerator / timebase.rate.denominator;
  const durationSeconds = totalFrames / framesPerSecond;

  const seekToPointer = (event: PointerEvent<HTMLDivElement>) => {
    onSeek(getPointerFraction(event) * durationSeconds);
  };

  const handleRulerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsScrubbing(true);
    seekToPointer(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") setSelectedId(null);
  };

  return (
    <div
      className="flex size-full min-h-40 flex-col gap-1"
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center justify-end gap-1">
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
      </div>
      <div className="relative min-h-0 flex-1">
        <TimelineCanvas
          peaks={peaks}
          ranges={ranges}
          timebase={timebase}
          totalFrames={totalFrames}
          view={zoom.view}
        />
        <div
          ref={scrollRef}
          className={scrollClassName}
          {...zoom.pinchHandlers}
        >
          <div
            className="relative h-full"
            style={{ width: `${zoom.zoom * 100}%` }}
          >
            {regions.map((region, index) => (
              <RegionOverlay
                key={region.id}
                region={region}
                index={index}
                totalFrames={totalFrames}
                timebase={timebase}
                isSelected={region.id === selectedId}
                onSelect={setSelectedId}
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
            <TimelinePlayhead
              mediaRef={mediaRef}
              isPlaying={isPlaying}
              durationSeconds={durationSeconds}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineTrack;
