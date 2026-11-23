import type { FC, RefObject } from "react";
import formatPlaybackTime from "@/lib/format/formatPlaybackTime";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import useCurrentTime from "./useCurrentTime";

type TimecodeDisplayProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  timebase: PlaybackTimebase;
  durationSeconds: number;
};

const TimecodeDisplay: FC<TimecodeDisplayProps> = ({
  mediaRef,
  isPlaying,
  timebase,
  durationSeconds,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  return (
    <div className="flex items-baseline gap-2 font-mono tabular-nums">
      <output
        aria-label="Current timecode"
        className="text-xl font-semibold text-foreground max-sm:text-lg"
      >
        {formatPlaybackTime(currentTime, timebase)}
      </output>
      <span className="text-xs text-muted-foreground max-sm:hidden">
        / {formatPlaybackTime(durationSeconds, timebase)}
      </span>
    </div>
  );
};

export default TimecodeDisplay;
