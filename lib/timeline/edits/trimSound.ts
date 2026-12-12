import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region, TimelineDocument } from "../createTimelineDocument";
import type { MovedSoundEdge, SoundEdgeMove } from "./moveSoundEdge";

import mergeRanges from "./mergeRanges";
import moveSoundEdge from "./moveSoundEdge";

type TrimSoundAction = Readonly<{ type: "trimSound" }> & SoundEdgeMove;

// A silence the drag shrank to nothing goes; a sound it shrank to nothing
// leaves two silences touching at the frame, which join (the left keeps
// its id).
const settle = (regions: readonly Region[], frame: number) => {
  const kept = regions.filter((region) => region.end > region.start);
  const left = kept.find((region) => region.end === frame);
  const right = kept.find((region) => region.start === frame);
  if (!left || !right) return kept;
  const joined = { ...left, end: right.end };
  return kept
    .filter((region) => region !== right)
    .map((region) => (region === left ? joined : region));
};

// What a sound gained came out of a silence; your added ranges lose it too.
const uncover = (added: readonly FrameRange[], gained: FrameRange) => {
  return added.flatMap((range) => {
    if (range.end <= gained.start || range.start >= gained.end) return [range];
    const pieces = [
      { start: range.start, end: gained.start },
      { start: gained.end, end: range.end },
    ];
    return pieces.filter((piece) => piece.end > piece.start);
  });
};

// Only a sound that grew took anything from a silence.
const findGained = (action: TrimSoundAction, frame: number) => {
  if (action.edge === "start") return { start: frame, end: action.start };
  return { start: action.end, end: frame };
};

const followAdded = (
  document: TimelineDocument,
  action: TrimSoundAction,
  moved: MovedSoundEdge,
) => {
  if (moved.created) return mergeRanges([...document.added, moved.created]);
  const gained = findGained(action, moved.frame);
  if (gained.end <= gained.start) return document.added;
  return uncover(document.added, gained);
};

const trimSound = (
  document: TimelineDocument,
  action: TrimSoundAction,
): TimelineDocument => {
  const { regions, totalFrames } = document;
  const moved = moveSoundEdge(regions, action, totalFrames);
  if (moved.regions === regions) return document;
  return {
    ...document,
    regions: settle(moved.regions, moved.frame),
    added: followAdded(document, action, moved),
  };
};

export type { TrimSoundAction };
export default trimSound;
