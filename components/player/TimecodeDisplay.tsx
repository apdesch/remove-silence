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

const timecodeClassName = "flex shrink-0 items-baseline gap-2 font-mono whitespace-nowrap tabular-nums";
// The total shows only when the whole row fits with it (608 px with a
// mouse, 680 px with touch's larger buttons), so it never wraps or crowds
// the controls; the playing timecode always shows.
const totalClassName = "text-xs text-muted-foreground @max-[38.5rem]:hidden pointer-coarse:@max-[43rem]:hidden";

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
    <div className={timecodeClassName}>
      <output
        aria-label="Current timecode"
        className="text-xl font-semibold text-foreground max-sm:text-lg"
      >
        {formatTimelineFrame(frame, timebase)}
      </output>
      <span className={totalClassName}>
        / {formatTimelineFrame(sequence.totalFrames, timebase)}
      </span>
    </div>
  );
};

export default TimecodeDisplay;
