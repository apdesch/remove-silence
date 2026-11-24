import type { Sequence } from "./buildSequence";
import type { Region } from "./createTimelineDocument";
import sequenceRange from "./sequenceRange";

// What the playhead snaps to, in sequence frames: silence edges, or clip
// edges after a cut.
const regionEdges = (region: Region) => [region.start, region.end];

const findSnapEdges = (sequence: Sequence, regions: readonly Region[]) => {
  if (!sequence.isCut) return regions.flatMap(regionEdges);
  return sequence.clips.flatMap((clip) => {
    const range = sequenceRange(clip);
    return [range.start, range.end];
  });
};

export default findSnapEdges;
