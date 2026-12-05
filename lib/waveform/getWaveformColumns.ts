import type { PeakLevel } from "./buildPeakPyramid";

import selectPeakLevel from "./selectPeakLevel";

type WaveformColumns = { minimums: Float32Array; maximums: Float32Array };

// Column n covers the share of the file from n × columnShare to
// (n + 1) × columnShare, so a column always shows the same audio, wherever
// the drawing starts.
type ColumnGrid = Readonly<{ firstColumn: number; columnShare: number }>;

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

// The nudge keeps a boundary that lands on a whole peak from flipping
// between neighbors when the same zoom is reached by another sum.
const getPeakRange = (peaksPerColumn: number, column: number) => {
  const from = Math.floor(column * peaksPerColumn + 1e-9);
  const next = Math.floor((column + 1) * peaksPerColumn + 1e-9);
  return { from, to: Math.max(from + 1, next) };
};

type ColumnRead = Readonly<{
  level: PeakLevel;
  peaksPerColumn: number;
  firstColumn: number;
}>;

// Zoomed in past one pair per column, a column blends the two pairs around
// its center, so the shape rises and falls smoothly instead of in steps a
// pair wide.
const blendExtremes = (level: PeakLevel, position: number) => {
  const last = level.minimums.length - 1;
  const before = Math.min(Math.max(Math.floor(position), 0), last);
  const after = Math.min(before + 1, last);
  const share = Math.min(Math.max(position - before, 0), 1);
  const blend = (values: Float32Array) => {
    const start = values[before] ?? 0;
    return start + ((values[after] ?? 0) - start) * share;
  };
  return { minimum: blend(level.minimums), maximum: blend(level.maximums) };
};

const readColumn = (read: ColumnRead, index: number) => {
  const { level, peaksPerColumn } = read;
  const center = (index + 0.5) * peaksPerColumn - 0.5;
  if (peaksPerColumn < 1) return blendExtremes(level, center);
  const { from, to } = getPeakRange(peaksPerColumn, index);
  return readExtremes(level, from, to);
};

const fillColumns = (read: ColumnRead, count: number): WaveformColumns => {
  const columns = emptyColumns(count);
  for (let column = 0; column < count; column += 1) {
    const extremes = readColumn(read, read.firstColumn + column);
    columns.minimums[column] = extremes.minimum;
    columns.maximums[column] = extremes.maximum;
  }
  return columns;
};

const getWaveformColumns = (
  levels: readonly PeakLevel[],
  columnCount: number,
  grid?: ColumnGrid,
): WaveformColumns => {
  const count = Math.max(Math.floor(columnCount), 0);
  const { firstColumn, columnShare } = grid ?? {
    firstColumn: 0,
    columnShare: 1 / count,
  };
  const samplesPerColumn = getTotalSamples(levels) * columnShare;
  const level = selectPeakLevel(levels, samplesPerColumn);
  const isDrawable = level !== undefined && samplesPerColumn > 0;
  if (!isDrawable) return emptyColumns(count);
  const peaksPerColumn = samplesPerColumn / level.samplesPerPeak;
  return fillColumns({ level, peaksPerColumn, firstColumn }, count);
};

export default getWaveformColumns;
