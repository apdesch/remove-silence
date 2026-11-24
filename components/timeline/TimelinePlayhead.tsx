import type { FC, RefObject } from "react";
import PlayheadMarker from "@/components/player/PlayheadMarker";
import useCurrentTime from "@/components/player/useCurrentTime";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";
import type { Sequence } from "@/lib/timeline/buildSequence";
import sourceToSequence from "@/lib/timeline/sourceToSequence";
import useFollowPlayhead from "./useFollowPlayhead";

type TimelinePlayheadProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  sequence: Sequence;
  framesPerSecond: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  followMode: FollowMode;
};

const lineClassName = "pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-playhead";

// Only this line re-renders each frame while playing.
const TimelinePlayhead: FC<TimelinePlayheadProps> = ({
  mediaRef,
  isPlaying,
  sequence,
  framesPerSecond,
  scrollRef,
  followMode,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const frame = sourceToSequence(sequence, currentTime * framesPerSecond);
  const isPlaceable = sequence.totalFrames > 0 && Number.isFinite(frame);
  const share = isPlaceable ? frame / sequence.totalFrames : 0;
  const fraction = Math.min(Math.max(share, 0), 1);
  useFollowPlayhead({
    scrollRef,
    fraction,
    isPlaying,
    mode: followMode,
  });
  return (
    <div
      data-testid="timeline-playhead"
      className={lineClassName}
      style={{ left: `${fraction * 100}%` }}
    >
      <PlayheadMarker />
    </div>
  );
};

export default TimelinePlayhead;
