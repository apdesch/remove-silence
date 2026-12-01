import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import type { SnapTo } from "./useSnapping";

type TimelineSeek = {
  sequence: Sequence;
  snapEdges: number[];
  snapTo: SnapTo;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};

// fraction is the pointer's place across the whole timeline content.
const toSeekSeconds = (
  seek: TimelineSeek,
  fraction: number,
  isShiftHeld: boolean,
) => {
  const { sequence, snapEdges, snapTo, rate } = seek;
  const frame = fraction * sequence.totalFrames;
  const snapped = snapTo(frame, snapEdges, isShiftHeld);
  const source = sequenceToSource(sequence, Math.floor(snapped));
  return frameMiddleSeconds(source, rate);
};

export type { TimelineSeek };
export default toSeekSeconds;
