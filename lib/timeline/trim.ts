import type { Region } from "./reducer";

type RegionEdge = "start" | "end";

const clamp = (value: number, minimum: number, maximum: number) => Math.min(Math.max(value, minimum), maximum);

const moveEdge = (region: Region, edge: RegionEdge, frame: number, totalFrames: number): Region =>
  edge === "start"
    ? { ...region, start: clamp(Math.round(frame), 0, region.end - 1) }
    : { ...region, end: clamp(Math.round(frame), region.start + 1, totalFrames) };

const overlapsOrTouches = (first: Region, second: Region) => first.start <= second.end && first.end >= second.start;

const absorbOverlaps = (regions: readonly Region[], trimmed: Region): readonly Region[] => {
  const others = regions.filter((region) => region.id !== trimmed.id);
  const absorbed = others.filter((region) => overlapsOrTouches(region, trimmed));
  const merged = absorbed.reduce(
    (combined, region) => ({ ...combined, start: Math.min(combined.start, region.start), end: Math.max(combined.end, region.end) }),
    trimmed,
  );
  return [...others.filter((region) => !absorbed.includes(region)), merged].toSorted((first, second) => first.start - second.start);
};

const trimRegion = (regions: readonly Region[], id: string, edge: RegionEdge, frame: number, totalFrames: number) => {
  const region = regions.find((candidate) => candidate.id === id);
  if (!region || !Number.isFinite(frame)) return regions;
  const trimmed = moveEdge(region, edge, frame, totalFrames);
  if (trimmed.start === region.start && trimmed.end === region.end) return regions;
  return absorbOverlaps(regions, trimmed);
};

export type { RegionEdge };
export default trimRegion;
