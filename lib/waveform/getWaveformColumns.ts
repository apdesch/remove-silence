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

type ColumnSpan = { firstPeak: number; peaksPerColumn: number };

const getPeakRange = (span: ColumnSpan, column: number) => {
  const from = Math.floor(span.firstPeak + column * span.peaksPerColumn);
  const next = Math.floor(span.firstPeak + (column + 1) * span.peaksPerColumn);
  return { from, to: Math.max(from + 1, next) };
};

const fillColumns = (
  level: PeakLevel,
  span: ColumnSpan,
  count: number,
): WaveformColumns => {
  const columns = emptyColumns(count);
  for (let column = 0; column < count; column += 1) {
    const { from, to } = getPeakRange(span, column);
    const extremes = readExtremes(level, from, to);
    columns.minimums[column] = extremes.minimum;
    columns.maximums[column] = extremes.maximum;
  }
  return columns;
};

type WaveformWindow = { start: number; end: number };

const wholeFile: WaveformWindow = { start: 0, end: 1 };

// One min/max pair per pixel column for the part of the file the window
// covers (as fractions of its length), read from the coarsest peak level
// that still has at least one peak per column.
const getWaveformColumns = (
  levels: readonly PeakLevel[],
  columnCount: number,
  window: WaveformWindow = wholeFile,
): WaveformColumns => {
  const count = Math.max(Math.floor(columnCount), 0);
  const totalSamples = getTotalSamples(levels);
  const samplesPerColumn = (totalSamples * (window.end - window.start)) / count;
  const level = selectPeakLevel(levels, samplesPerColumn);
  const isDrawable = level !== undefined && samplesPerColumn > 0;
  if (!isDrawable) return emptyColumns(count);
  const span = {
    firstPeak: (window.start * totalSamples) / level.samplesPerPeak,
    peaksPerColumn: samplesPerColumn / level.samplesPerPeak,
  };
  return fillColumns(level, span, count);
};

export default getWaveformColumns;
