import type { FC, RefObject } from "react";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";

import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import sourceToSequence from "@/lib/timeline/sourceToSequence";

import useCurrentTime from "./useCurrentTime";

type TimecodeDisplayProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  timebase: PlaybackTimebase;
  sequence: Sequence;
};

const TimecodeDisplay: FC<TimecodeDisplayProps> = ({
  mediaRef,
  isPlaying,
  timebase,
  sequence,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const sourceFrame = frameAtSeconds(currentTime, timebase.rate);
  const frame = sourceToSequence(sequence, sourceFrame);
  return (
    <div className="flex items-baseline gap-2 font-mono tabular-nums">
      <output
        aria-label="Current timecode"
        className="text-xl font-semibold text-foreground max-sm:text-lg"
      >
        {formatTimelineFrame(frame, timebase)}
      </output>
      <span className="text-xs text-muted-foreground max-sm:hidden">
        / {formatTimelineFrame(sequence.totalFrames, timebase)}
      </span>
    </div>
  );
};

export default TimecodeDisplay;
