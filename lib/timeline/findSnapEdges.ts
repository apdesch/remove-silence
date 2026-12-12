import type { Region } from "./createTimelineDocument";

const findSnapEdges = (regions: readonly Region[]) => {
  return regions.flatMap((region) => [region.start, region.end]);
};

export default findSnapEdges;
