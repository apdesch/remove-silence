import type { FC, RefObject } from "react";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";

import useCurrentTime from "./useCurrentTime";

type TimecodeDisplayProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  timebase: PlaybackTimebase;
  totalFrames: number;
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
  totalFrames,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const onScreen = frameAtSeconds(currentTime, timebase.rate);
  const frame = Math.min(onScreen, totalFrames);
  return (
    <div className={timecodeClassName}>
      <output
        aria-label="Current timecode"
        className="text-xl font-semibold text-foreground max-sm:text-lg"
      >
        {formatTimelineFrame(frame, timebase)}
      </output>
      <span className={totalClassName}>
        / {formatTimelineFrame(totalFrames, timebase)}
      </span>
    </div>
  );
};

export default TimecodeDisplay;
