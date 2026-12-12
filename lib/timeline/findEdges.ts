import type { Region } from "./createTimelineDocument";

import findSounds from "./findSounds";

// Where the playhead stops on its way from edge to edge: the ends of every
// sound and silence.
const findEdges = (
  regions: readonly Region[],
  totalFrames: number,
): readonly number[] => {
  const sounds = findSounds(regions, totalFrames);
  const edges = [...sounds, ...regions].flatMap(({ start, end }) => {
    return [start, end];
  });
  return [...new Set(edges)].toSorted((first, second) => first - second);
};

export default findEdges;
