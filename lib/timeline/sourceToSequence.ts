import type { Sequence } from "./buildSequence";

// Where a file frame sits in the sequence. Removed material maps to where
// playback picks up again: the next clip.
const sourceToSequence = (sequence: Sequence, frame: number) => {
  const clip = sequence.clips.findLast((candidate) => {
    return candidate.sourceStart <= frame;
  });
  if (!clip) return 0;
  const clipEnd = clip.sequenceStart + clip.sourceEnd - clip.sourceStart;
  const offset = frame - clip.sourceStart;
  if (frame < clip.sourceEnd) return clip.sequenceStart + offset;
  return clipEnd;
};

export default sourceToSequence;
