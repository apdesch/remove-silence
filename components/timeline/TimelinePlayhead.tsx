import type { FC, RefObject } from "react";
import PlayheadMarker from "@/components/player/PlayheadMarker";
import useCurrentTime from "@/components/player/useCurrentTime";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";
import useFollowPlayhead from "./useFollowPlayhead";

type TimelinePlayheadProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  durationSeconds: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  followMode: FollowMode;
};

const lineClassName = "pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-playhead";

// Only this line re-renders each frame while playing.
const TimelinePlayhead: FC<TimelinePlayheadProps> = ({
  mediaRef,
  isPlaying,
  durationSeconds,
  scrollRef,
  followMode,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const isPlaceable = durationSeconds > 0 && Number.isFinite(currentTime);
  const fraction = isPlaceable ? Math.min(currentTime / durationSeconds, 1) : 0;
  useFollowPlayhead(scrollRef, fraction, isPlaying, followMode);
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
