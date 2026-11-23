import type { Region } from "./createTimelineDocument";

type RegionEdge = "start" | "end";

const clamp = (value: number, minimum: number, maximum: number) => {
  return Math.min(Math.max(value, minimum), maximum);
};

const byStart = (first: Region, second: Region) => first.start - second.start;

const moveEdge = (
  region: Region,
  edge: RegionEdge,
  frame: number,
  totalFrames: number,
): Region => {
  const wholeFrame = Math.round(frame);
  const start = clamp(wholeFrame, 0, region.end - 1);
  if (edge === "start") return { ...region, start };

  return { ...region, end: clamp(wholeFrame, region.start + 1, totalFrames) };
};

const overlapsOrTouches = (first: Region, second: Region) => {
  return first.start <= second.end && first.end >= second.start;
};

const combine = (combined: Region, region: Region): Region => ({
  ...combined,
  start: Math.min(combined.start, region.start),
  end: Math.max(combined.end, region.end),
});

const absorbOverlaps = (
  regions: readonly Region[],
  trimmed: Region,
): readonly Region[] => {
  const others = regions.filter((region) => region.id !== trimmed.id);
  const absorbed = others.filter((region) => {
    return overlapsOrTouches(region, trimmed);
  });
  const untouched = others.filter((region) => !absorbed.includes(region));
  return [...untouched, absorbed.reduce(combine, trimmed)].toSorted(byStart);
};

const trimRegion = (
  regions: readonly Region[],
  id: string,
  edge: RegionEdge,
  frame: number,
  totalFrames: number,
) => {
  const region = regions.find((candidate) => candidate.id === id);
  if (!region || !Number.isFinite(frame)) return regions;
  const trimmed = moveEdge(region, edge, frame, totalFrames);
  const isUnchanged =
    trimmed.start === region.start && trimmed.end === region.end;
  if (isUnchanged) return regions;
  return absorbOverlaps(regions, trimmed);
};

export type { RegionEdge };
export default trimRegion;
