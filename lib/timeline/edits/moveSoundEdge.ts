import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "../createTimelineDocument";
import type { RegionEdge } from "../trimRegion";

import createUniqueRegion from "./createUniqueRegion";

type SoundEdgeMove = Readonly<{
  start: number;
  end: number;
  edge: RegionEdge;
  frame: number;
}>;

type MovedSoundEdge = Readonly<{
  regions: readonly Region[];
  frame: number;
  created: FrameRange | null;
}>;

const clamp = (value: number, first: number, second: number) => {
  const low = Math.min(first, second);
  return Math.min(Math.max(value, low), Math.max(first, second));
};

const findNeighbor = (regions: readonly Region[], move: SoundEdgeMove) => {
  return regions.find((region) => {
    if (move.edge === "start") return region.end === move.start;
    return region.start === move.end;
  });
};

const findOuterLimit = (
  move: SoundEdgeMove,
  neighbor: Region | undefined,
  totalFrames: number,
) => {
  if (move.edge === "start") return neighbor?.start ?? 0;
  return neighbor?.end ?? totalFrames;
};

const reshape = (neighbor: Region, edge: RegionEdge, frame: number) => {
  if (edge === "start") return { ...neighbor, end: frame };
  return { ...neighbor, start: frame };
};

const createAtEdge = (edge: RegionEdge, frame: number, totalFrames: number) => {
  if (edge === "start") return { start: 0, end: frame };
  return { start: frame, end: totalFrames };
};

// A sound's edge is its neighbor silence's edge: moving it reshapes that
// silence, which may shrink to nothing (joined on release by trimSound),
// and the sound itself may shrink to nothing. At the file's edge, where no
// silence is beside the sound, moving it inward creates one.
const moveSoundEdge = (
  regions: readonly Region[],
  move: SoundEdgeMove,
  totalFrames: number,
): MovedSoundEdge => {
  const { edge } = move;
  const boundary = edge === "start" ? move.start : move.end;
  const unchanged = { regions, frame: boundary, created: null };
  if (!Number.isFinite(move.frame)) return unchanged;
  const neighbor = findNeighbor(regions, move);
  const outer = findOuterLimit(move, neighbor, totalFrames);
  const inner = edge === "start" ? move.end : move.start;
  const frame = clamp(Math.round(move.frame), outer, inner);
  if (frame === boundary) return unchanged;
  if (neighbor) {
    const reshaped = reshape(neighbor, edge, frame);
    const moved = regions.map((region) => {
      return region === neighbor ? reshaped : region;
    });
    return { regions: moved, frame, created: null };
  }
  const created = createAtEdge(edge, frame, totalFrames);
  const region = createUniqueRegion(regions, created);
  const withCreated = [...regions, region].toSorted(
    (first, second) => first.start - second.start,
  );
  return { regions: withCreated, frame, created };
};

export type { MovedSoundEdge, SoundEdgeMove };
export default moveSoundEdge;
