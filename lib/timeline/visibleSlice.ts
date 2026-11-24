import type { SequenceClip } from "./buildSequence";
import type { TimelineView } from "./getTimelineView";

type Slice = Readonly<{
  firstFrame: number;
  lastFrame: number;
  sourceStart: number;
}>;

// The part of a clip inside the view, in sequence frames, and the file
// frame its first visible frame shows. Null when the clip is out of view.
const visibleSlice = (clip: SequenceClip, view: TimelineView): Slice | null => {
  const length = clip.sourceEnd - clip.sourceStart;
  const firstFrame = Math.max(clip.sequenceStart, view.firstFrame);
  const lastFrame = Math.min(clip.sequenceStart + length, view.lastFrame);
  if (lastFrame <= firstFrame) return null;
  const sourceStart = clip.sourceStart + firstFrame - clip.sequenceStart;
  return { firstFrame, lastFrame, sourceStart };
};

export type { Slice };
export default visibleSlice;
