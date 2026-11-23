import type { PeakLevel } from "./buildPeakPyramid";

const selectPeakLevel = (
  levels: readonly PeakLevel[],
  samplesPerPixel: number,
) => {
  const fitting = levels.findLast((level) => {
    return level.samplesPerPeak <= samplesPerPixel;
  });
  return fitting ?? levels[0];
};

export default selectPeakLevel;
