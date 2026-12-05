import type { Region } from "../createTimelineDocument";

// On a region's edge or inside it, a split marks nothing a region doesn't.
const isOnRegion = (regions: readonly Region[], frame: number) => {
  return regions.some((region) => {
    return region.start <= frame && frame <= region.end;
  });
};

export default isOnRegion;
