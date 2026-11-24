import type { Sequence } from "./buildSequence";

// The file frame shown at a sequence frame. Past a clip's end (a gap, or
// the very end) the count carries on from that clip's last frame, which in
// gaps mode is the same frame of the file.
const sequenceToSource = (sequence: Sequence, frame: number) => {
  const clip = sequence.clips.findLast((candidate) => {
    return candidate.sequenceStart <= frame;
  });
  if (!clip) return frame;
  const length = clip.sourceEnd - clip.sourceStart;
  const offset = frame - clip.sequenceStart;
  if (offset <= length) return clip.sourceStart + offset;
  return clip.sourceEnd + offset - length;
};

export default sequenceToSource;
