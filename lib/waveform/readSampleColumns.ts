type WaveformColumns = { minimums: Float32Array; maximums: Float32Array };

// Column c covers samples start + c × samplesPerColumn up to the next
// column, counted in the samples array (fractions allowed). endsFile says
// the samples run to the file's end, so columns past them are silence.
type SampleGrid = Readonly<{
  start: number;
  samplesPerColumn: number;
  endsFile?: boolean;
}>;

// The signal between two samples is the straight line joining them, so a
// column narrower than a sample still draws its piece of that line.
const readAt = (samples: Float32Array, position: number) => {
  const index = Math.floor(position);
  const before = samples[index] ?? 0;
  const after = samples[index + 1] ?? before;
  return before + (after - before) * (position - index);
};

const columnExtremes = (samples: Float32Array, from: number, to: number) => {
  let minimum = Math.min(readAt(samples, from), readAt(samples, to));
  let maximum = Math.max(readAt(samples, from), readAt(samples, to));
  for (let index = Math.ceil(from); index < to; index += 1) {
    const value = samples[index] ?? 0;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  return { minimum, maximum };
};

// Each column's lowest and highest point of the audio itself, for drawing
// zoomed in past the peak levels (DECISIONS #130). Null when the samples
// don't cover every column, so the caller falls back to the peaks; the
// file's last columns reach past its last sample, so they're drawn flat
// instead, or the whole view turned coarse at the end of the file.
const readSampleColumns = (
  samples: Float32Array,
  grid: SampleGrid,
  count: number,
): WaveformColumns | null => {
  const end = grid.start + grid.samplesPerColumn * count;
  const isShort = end > samples.length - 1 && !grid.endsFile;
  if (grid.start < 0 || isShort) return null;
  const minimums = new Float32Array(count);
  const maximums = new Float32Array(count);
  for (let column = 0; column < count; column += 1) {
    const from = grid.start + column * grid.samplesPerColumn;
    const to = from + grid.samplesPerColumn;
    const extremes = columnExtremes(samples, from, to);
    minimums[column] = extremes.minimum;
    maximums[column] = extremes.maximum;
  }
  return { minimums, maximums };
};

export default readSampleColumns;
