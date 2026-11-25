import type { Sequence } from "./buildSequence";

// Where a file frame sits in the sequence. Removed material maps to where
// playback picks up again: the next clip with ripple, the same time with gaps.
const sourceToSequence = (sequence: Sequence, frame: number) => {
  const clip = sequence.clips.findLast((candidate) => {
    return candidate.sourceStart <= frame;
  });
  const isGaps = sequence.mode === "gaps";
  if (!clip) return isGaps ? frame : 0;
  const clipEnd = clip.sequenceStart + clip.sourceEnd - clip.sourceStart;
  const offset = frame - clip.sourceStart;
  if (frame < clip.sourceEnd) return clip.sequenceStart + offset;
  return isGaps ? frame : clipEnd;
};

export default sourceToSequence;
