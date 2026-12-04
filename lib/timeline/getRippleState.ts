import type { Region } from "./createTimelineDocument";

import computeKeptRanges from "./computeKeptRanges";

type RippleState = Readonly<{ canRipple: boolean; label: string }>;

const nothingLeft: RippleState = {
  canRipple: false,
  label: "Ripple delete (nothing would be left)",
};

const getRippleState = (
  regions: readonly Region[],
  totalFrames: number,
  isCut: boolean,
): RippleState => {
  const hasRemovals = regions.some((region) => region.state === "remove");
  const leavesNothing = computeKeptRanges(regions, totalFrames).length === 0;
  if (hasRemovals && leavesNothing) return nothingLeft;
  return { canRipple: !isCut && hasRemovals, label: "Ripple delete" };
};

export type { RippleState };
export default getRippleState;
