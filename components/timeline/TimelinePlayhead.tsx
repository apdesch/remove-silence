import type { FC, PointerEventHandler, RefObject } from "react";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import sourceToSequence from "@/lib/timeline/sourceToSequence";

import PlayheadMarker from "@/components/player/PlayheadMarker";
import useIsTapeRunning from "@/components/player/tape/useIsTapeRunning";
import useCurrentTime from "@/components/player/useCurrentTime";

import useFollowPlayhead from "./useFollowPlayhead";

type TimelinePlayheadProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  sequence: Sequence;
  rate: FrameRate;
  scrollRef: RefObject<HTMLDivElement | null>;
  contentWidth: number;
  followMode: FollowMode;
  grabHandlers: GrabHandlers;
};

type GrabHandlers = {
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onPointerMove: PointerEventHandler<HTMLDivElement>;
  onPointerUp: PointerEventHandler<HTMLDivElement>;
  onPointerCancel: PointerEventHandler<HTMLDivElement>;
};

const lineClassName = "pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-playhead";

// On touch, a strip around the line grabs the playhead before the track can
// scroll, 32 px wide like the trim handles, which stay on top of it.
const grabClassName = "pointer-events-auto absolute top-[32px] bottom-0 left-1/2 hidden w-8 -translate-x-1/2 touch-none pointer-coarse:block";

// Only this line re-renders each frame while playing.
const TimelinePlayhead: FC<TimelinePlayheadProps> = ({
  mediaRef,
  isPlaying,
  sequence,
  rate,
  scrollRef,
  contentWidth,
  followMode,
  grabHandlers,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const isTapeRunning = useIsTapeRunning();
  // The start of the frame on screen, where B splits, so zoomed in the line
  // sits on the cut instead of partway into the frame.
  const onScreen = frameAtSeconds(currentTime, rate);
  const frame = sourceToSequence(sequence, onScreen);
  const isPlaceable = sequence.totalFrames > 0 && Number.isFinite(frame);
  const share = isPlaceable ? frame / sequence.totalFrames : 0;
  const fraction = Math.min(Math.max(share, 0), 1);
  // A whole pixel, shared with the follow scroll: a fixed playhead then
  // stays on the same pixel instead of wobbling by rounding. The line is
  // placed in percent, rounded by CSS, so while the window is resized it
  // stretches with the silences; contentWidth only updates once it stops.
  const playheadX = Math.round(fraction * contentWidth);
  const isMeasured = contentWidth > 0;
  useFollowPlayhead({
    scrollRef,
    frame: isPlaceable ? frame : 0,
    playheadX,
    isPlaying: (isPlaying || isTapeRunning) && isMeasured,
    mode: followMode,
  });
  return (
    <div
      data-testid="timeline-playhead"
      className={lineClassName}
      style={{ left: `round(${fraction * 100}%, 1px)` }}
    >
      <PlayheadMarker />
      <div
        aria-hidden
        data-keeps-selection
        className={grabClassName}
        {...grabHandlers}
      />
    </div>
  );
};

export default TimelinePlayhead;
