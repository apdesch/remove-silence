import type { Region } from "./createTimelineDocument";

type RegionEdge = "start" | "end";
type EdgeLimits = { earliest: number; latest: number };

const clamp = (value: number, minimum: number, maximum: number) => {
  return Math.min(Math.max(value, minimum), maximum);
};

// The free space this region may grow into: up to the previous region's
// end and the next region's start, or the file's ends.
const findLimits = (
  regions: readonly Region[],
  region: Region,
  totalFrames: number,
): EdgeLimits => {
  const before = regions.filter((other) => other.end <= region.start);
  const after = regions.filter((other) => other.start >= region.end);
  const earliest = Math.max(0, ...before.map((other) => other.end));
  const latest = Math.min(totalFrames, ...after.map((other) => other.start));
  return { earliest, latest };
};

const moveEdge = (
  region: Region,
  edge: RegionEdge,
  frame: number,
  limits: EdgeLimits,
): Region => {
  const wholeFrame = Math.round(frame);
  const start = clamp(wholeFrame, limits.earliest, region.end - 1);
  if (edge === "start") return { ...region, start };
  return { ...region, end: clamp(wholeFrame, region.start + 1, limits.latest) };
};

// Moves one edge to a frame, clamped so it never crosses its own other
// edge, a neighbouring region or the file's ends. Neighbours are never
// changed: dragging into one stops at its edge.
const trimRegion = (
  regions: readonly Region[],
  id: string,
  edge: RegionEdge,
  frame: number,
  totalFrames: number,
) => {
  const region = regions.find((candidate) => candidate.id === id);
  if (!region || !Number.isFinite(frame)) return regions;
  const limits = findLimits(regions, region, totalFrames);
  const trimmed = moveEdge(region, edge, frame, limits);
  const isUnchanged =
    trimmed.start === region.start && trimmed.end === region.end;
  if (isUnchanged) return regions;
  return regions.map((other) => (other.id === id ? trimmed : other));
};

export type { RegionEdge };
export default trimRegion;
