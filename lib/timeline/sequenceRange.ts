import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { SequenceClip } from "./buildSequence";

const sequenceRange = (clip: SequenceClip): FrameRange => {
  const length = clip.sourceEnd - clip.sourceStart;
  return { start: clip.sequenceStart, end: clip.sequenceStart + length };
};

export default sequenceRange;
