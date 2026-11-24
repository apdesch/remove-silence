import formatDuration from "@/lib/format/formatDuration";
import emptyValue from "@/lib/format/emptyValue";
import computeKeptRanges from "./computeKeptRanges";
import type { Region } from "./createTimelineDocument";

const countRemovedFrames = (
  regions: readonly Region[],
  totalFrames: number,
) => {
  const kept = computeKeptRanges(regions, totalFrames);
  const keptFrames = kept.reduce((sum, range) => {
    return sum + range.end - range.start;
  }, 0);
  return totalFrames - keptFrames;
};

const removesEverything = "Removes everything: nothing would be left";

const pluralCuts = (count: number) => {
  return count === 1 ? "1 cut" : `${count} cuts`;
};

// "0:12 of 1:40 (12%)"
const describeAmount = (removed: number, total: number, rate: number) => {
  const toTime = (frames: number) => formatDuration(frames / rate);
  const percent = Math.round((removed / total) * 100);
  return `${toTime(removed)} of ${toTime(total)} (${percent}%)`;
};

// "Removes 0:12 of 1:40 (12%) · 9 cuts", from frame counts.
const describeRemoval = (
  regions: readonly Region[] | null,
  totalFrames: number,
  framesPerSecond: number,
) => {
  const isUnknown = !regions || totalFrames <= 0 || framesPerSecond <= 0;
  if (isUnknown) return emptyValue;
  const cutCount = regions.filter((region) => region.state === "remove").length;
  if (cutCount === 0) return "Removes nothing";
  const removed = countRemovedFrames(regions, totalFrames);
  if (removed >= totalFrames) return removesEverything;
  const amount = describeAmount(removed, totalFrames, framesPerSecond);
  return `Removes ${amount} · ${pluralCuts(cutCount)}`;
};

export default describeRemoval;
