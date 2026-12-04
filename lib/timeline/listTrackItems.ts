import type { Sequence } from "./buildSequence";
import type { Region } from "./createTimelineDocument";

import findClips from "./findClips";
import sequenceRange from "./sequenceRange";

type TrackSelection =
  | { kind: "silence"; id: string }
  | { kind: "clip"; start: number; end: number }
  | { kind: "cut"; index: number };
type TrackItem = Readonly<{
  key: string;
  start: number;
  end: number;
  selection: TrackSelection;
}>;

const byStart = (first: TrackItem, second: TrackItem) => {
  return first.start - second.start;
};

const listUncut = (regions: readonly Region[], totalFrames: number) => {
  const clips = findClips(regions, totalFrames).map((clip): TrackItem => ({
    key: `clip-${clip.start}`,
    ...clip,
    selection: { kind: "clip", ...clip },
  }));
  const silences = regions.map((region): TrackItem => ({
    key: region.id,
    start: region.start,
    end: region.end,
    selection: { kind: "silence", id: region.id },
  }));
  return [...clips, ...silences].toSorted(byStart);
};

// Everything selectable on the track in time order, in sequence frames:
// clips and silences before a cut, the cut sequence's clips after one.
const listTrackItems = (
  sequence: Sequence,
  regions: readonly Region[],
  totalFrames: number,
): readonly TrackItem[] => {
  if (!sequence.isCut) return listUncut(regions, totalFrames);
  return sequence.clips.map((clip, index) => ({
    key: `cut-${index}`,
    ...sequenceRange(clip),
    selection: { kind: "cut", index },
  }));
};

export type { TrackItem, TrackSelection };
export default listTrackItems;
