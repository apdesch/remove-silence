import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { SequenceClip } from "./buildSequence";

// Where a clip sits on the timeline, in sequence frames.
const sequenceRange = (clip: SequenceClip): FrameRange => {
  const length = clip.sourceEnd - clip.sourceStart;
  return { start: clip.sequenceStart, end: clip.sequenceStart + length };
};

export default sequenceRange;
