import type { Sequence } from "./buildSequence";
import type { Region } from "./createTimelineDocument";

import findClips from "./findClips";

const sourceEdges = ({ mode, clips }: Sequence) => {
  return clips.flatMap((clip, index) => {
    // Rippled clips touch: one's end and the next's start are one place.
    const isJoin = mode === "ripple" && index < clips.length - 1;
    return isJoin ? [clip.sourceStart] : [clip.sourceStart, clip.sourceEnd];
  });
};

// Where the playhead stops on its way from edge to edge, in source frames:
// the ends of every clip and silence, and each split.
const findEdges = (
  sequence: Sequence,
  regions: readonly Region[],
  splits: readonly number[],
): readonly number[] => {
  if (sequence.isCut) return sourceEdges(sequence);
  const clips = findClips(regions, sequence.totalFrames, splits);
  const edges = [...clips, ...regions].flatMap(({ start, end }) => {
    return [start, end];
  });
  return [...new Set(edges)].toSorted((first, second) => first - second);
};

export default findEdges;
