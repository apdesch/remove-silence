import type { FC, RefObject } from "react";
import formatTimecode from "@/lib/format/formatTimecode";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";
import sourceToSequence from "@/lib/timeline/sourceToSequence";
import useCurrentTime from "./useCurrentTime";

type TimecodeDisplayProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  timebase: PlaybackTimebase;
  sequence: Sequence;
};

// A frame is on screen from its start until the next one, so round down.
// The small nudge keeps 0.04 s at 25 fps from landing on frame 0.
const frameNudge = 1e-6;

// Shows sequence time: the file's own time before a cut, the cut
// sequence's after one, the way an NLE shows its timeline.
const TimecodeDisplay: FC<TimecodeDisplayProps> = ({
  mediaRef,
  isPlaying,
  timebase,
  sequence,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const { rate, isDropFrame, startFrame } = timebase;
  const framesPerSecond = rate.numerator / rate.denominator;
  const sourceFrame = Math.floor(currentTime * framesPerSecond + frameNudge);
  const frame = sourceToSequence(sequence, sourceFrame);
  const options = { dropFrame: isDropFrame };
  return (
    <div className="flex items-baseline gap-2 font-mono tabular-nums">
      <output
        aria-label="Current timecode"
        className="text-xl font-semibold text-foreground max-sm:text-lg"
      >
        {formatTimecode(startFrame + frame, rate, options)}
      </output>
      <span className="text-xs text-muted-foreground max-sm:hidden">
        / {formatTimecode(startFrame + sequence.totalFrames, rate, options)}
      </span>
    </div>
  );
};

export default TimecodeDisplay;
