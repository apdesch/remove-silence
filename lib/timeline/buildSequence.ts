import type { FrameRange } from "@/lib/detect/toFrameRegions";

type SequenceClip = Readonly<{
  sourceStart: number;
  sourceEnd: number;
  sequenceStart: number;
}>;

type Sequence = Readonly<{
  clips: readonly SequenceClip[];
  totalFrames: number;
}>;

// Clips sit back to back: each starts where the one before ends.
const placeClips = (cuts: readonly FrameRange[]) => {
  const clips: SequenceClip[] = [];
  let position = 0;
  for (const cut of cuts) {
    const sequenceStart = position;
    clips.push({ sourceStart: cut.start, sourceEnd: cut.end, sequenceStart });
    position = sequenceStart + cut.end - cut.start;
  }
  return { clips, totalFrames: position };
};

const wholeFile = (sourceFrames: number): Sequence => {
  const clip = { sourceStart: 0, sourceEnd: sourceFrames, sequenceStart: 0 };
  return { clips: [clip], totalFrames: sourceFrames };
};

const buildSequence = (
  cuts: readonly FrameRange[] | null,
  sourceFrames: number,
): Sequence => {
  if (!cuts) return wholeFile(sourceFrames);
  return placeClips(cuts);
};

export type { Sequence, SequenceClip };
export default buildSequence;
