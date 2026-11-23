import type { PeakLevel } from "./buildPeakPyramid";
import selectPeakLevel from "./selectPeakLevel";

type WaveformColumns = { minimums: Float32Array; maximums: Float32Array };

const getTotalSamples = (levels: readonly PeakLevel[]) => {
  const finest = levels[0];
  if (!finest) return 0;
  return finest.minimums.length * finest.samplesPerPeak;
};

const readExtremes = (level: PeakLevel, from: number, to: number) => {
  let minimum = 0;
  let maximum = 0;
  for (let peak = from; peak < to; peak += 1) {
    minimum = Math.min(minimum, level.minimums[peak] ?? 0);
    maximum = Math.max(maximum, level.maximums[peak] ?? 0);
  }
  return { minimum, maximum };
};

const emptyColumns = (count: number): WaveformColumns => {
  const empty = new Float32Array(count);
  return { minimums: empty, maximums: empty.slice() };
};

const fillColumns = (
  level: PeakLevel,
  peaksPerColumn: number,
  count: number,
): WaveformColumns => {
  const columns = emptyColumns(count);
  for (let column = 0; column < count; column += 1) {
    const from = Math.floor(column * peaksPerColumn);
    const to = Math.max(from + 1, Math.floor((column + 1) * peaksPerColumn));
    const extremes = readExtremes(level, from, to);
    columns.minimums[column] = extremes.minimum;
    columns.maximums[column] = extremes.maximum;
  }
  return columns;
};

// One min/max pair per pixel column, read from the coarsest peak level
// that still has at least one peak per column.
const getWaveformColumns = (
  levels: readonly PeakLevel[],
  columnCount: number,
): WaveformColumns => {
  const count = Math.max(Math.floor(columnCount), 0);
  const samplesPerColumn = getTotalSamples(levels) / count;
  const level = selectPeakLevel(levels, samplesPerColumn);
  const isDrawable = level !== undefined && samplesPerColumn > 0;
  if (!isDrawable) return emptyColumns(count);
  return fillColumns(level, samplesPerColumn / level.samplesPerPeak, count);
};

export default getWaveformColumns;
