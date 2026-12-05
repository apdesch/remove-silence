type PeakLevel = Readonly<{
  samplesPerPeak: number;
  minimums: Float32Array<ArrayBuffer>;
  maximums: Float32Array<ArrayBuffer>;
}>;

type Extremes = Readonly<{ minimum: number; maximum: number }>;

// 5 ms of the 16 kHz analysis audio: fine enough that zoomed all the way in
// the shape still follows a word, at about 2.9 MB an hour of mono audio.
const baseSamplesPerPeak = 80;

const bucketExtremes = (samples: Float32Array, start: number, end: number) => {
  let minimum = 0;
  let maximum = 0;
  for (const sample of samples.subarray(start, end)) {
    if (sample < minimum) minimum = sample;
    if (sample > maximum) maximum = sample;
  }
  return { minimum, maximum };
};

const toLevel = (
  extremes: readonly Extremes[],
  samplesPerPeak: number,
): PeakLevel => {
  return {
    samplesPerPeak,
    minimums: Float32Array.from(extremes, (pair) => pair.minimum),
    maximums: Float32Array.from(extremes, (pair) => pair.maximum),
  };
};

const buildBaseLevel = (samples: Float32Array) => {
  const count = Math.ceil(samples.length / baseSamplesPerPeak);
  const extremes = Array.from({ length: count }, (_, peak) => {
    const start = peak * baseSamplesPerPeak;
    return bucketExtremes(samples, start, start + baseSamplesPerPeak);
  });
  return toLevel(extremes, baseSamplesPerPeak);
};

const halveLevel = (level: PeakLevel) => {
  const { minimums, maximums } = level;
  const count = Math.ceil(minimums.length / 2);
  const extremes = Array.from({ length: count }, (_, peak) => {
    const first = peak * 2;
    return {
      minimum: Math.min(minimums[first] ?? 0, minimums[first + 1] ?? 0),
      maximum: Math.max(maximums[first] ?? 0, maximums[first + 1] ?? 0),
    };
  });
  return toLevel(extremes, level.samplesPerPeak * 2);
};

const addCoarserLevels = (
  levels: readonly PeakLevel[],
): readonly PeakLevel[] => {
  const coarsest = levels.at(-1);
  if (!coarsest || coarsest.minimums.length <= 1) return levels;
  return addCoarserLevels([...levels, halveLevel(coarsest)]);
};

const buildPeakPyramid = (samples: Float32Array) => {
  return addCoarserLevels([buildBaseLevel(samples)]);
};

export type { PeakLevel };
export default buildPeakPyramid;
