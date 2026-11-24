import type { FrameRange } from "@/lib/detect/toFrameRegions";

type SequenceMode = "ripple" | "gaps";
type SequenceClip = Readonly<{
  sourceStart: number;
  sourceEnd: number;
  sequenceStart: number;
}>;
type Sequence = Readonly<{
  mode: SequenceMode;
  clips: readonly SequenceClip[];
  totalFrames: number;
  isCut: boolean;
}>;

const placeClips = (cuts: readonly FrameRange[], mode: SequenceMode) => {
  const clips: SequenceClip[] = [];
  let position = 0;
  for (const cut of cuts) {
    const sequenceStart = mode === "gaps" ? cut.start : position;
    clips.push({ sourceStart: cut.start, sourceEnd: cut.end, sequenceStart });
    position = sequenceStart + cut.end - cut.start;
  }
  return { clips, rippledFrames: position };
};

const wholeFile = (sourceFrames: number, mode: SequenceMode): Sequence => {
  const clip = { sourceStart: 0, sourceEnd: sourceFrames, sequenceStart: 0 };
  return {
    mode,
    clips: [clip],
    totalFrames: sourceFrames,
    isCut: false,
  };
};

// The timeline's own clock. Before a cut it's the file itself, one clip.
// After one, ripple places clips back to back; gaps keeps their times.
const buildSequence = (
  cuts: readonly FrameRange[] | null,
  sourceFrames: number,
  mode: SequenceMode,
): Sequence => {
  if (!cuts) return wholeFile(sourceFrames, mode);
  const { clips, rippledFrames } = placeClips(cuts, mode);
  return {
    mode,
    clips,
    totalFrames: mode === "gaps" ? sourceFrames : rippledFrames,
    isCut: true,
  };
};

export type { Sequence, SequenceClip, SequenceMode };
export default buildSequence;
