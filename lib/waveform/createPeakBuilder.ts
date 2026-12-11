import createFloatList from "@/lib/analysis/createFloatList";

type PeakLevel = Readonly<{
  samplesPerPeak: number;
  minimums: Float32Array<ArrayBuffer>;
  maximums: Float32Array<ArrayBuffer>;
}>;

// 5 ms of the 16 kHz analysis audio: fine enough that zoomed all the way in
// the shape still follows a word, at about 2.9 MB an hour of mono audio.
const baseSamplesPerPeak = 80;

const halveLevel = ({ minimums, maximums, samplesPerPeak }: PeakLevel) => {
  const count = Math.ceil(minimums.length / 2);
  const lows = new Float32Array(count);
  const highs = new Float32Array(count);
  for (let peak = 0; peak < count; peak += 1) {
    const [first, second] = [peak * 2, peak * 2 + 1];
    lows[peak] = Math.min(minimums[first] ?? 0, minimums[second] ?? 0);
    highs[peak] = Math.max(maximums[first] ?? 0, maximums[second] ?? 0);
  }
  return {
    samplesPerPeak: samplesPerPeak * 2,
    minimums: lows,
    maximums: highs,
  };
};

const addCoarserLevels = (
  levels: readonly PeakLevel[],
): readonly PeakLevel[] => {
  const coarsest = levels.at(-1);
  if (!coarsest || coarsest.minimums.length <= 1) return levels;
  return addCoarserLevels([...levels, halveLevel(coarsest)]);
};

// Each 80-sample bucket's lowest and highest sample, counting from zero,
// then every coarser level halved from it. Buckets carry across chunks.
const createPeakBuilder = () => {
  const [minimums, maximums] = [createFloatList(), createFloatList()];
  let [minimum, maximum, count] = [0, 0, 0];
  const close = () => {
    minimums.push(minimum);
    maximums.push(maximum);
    [minimum, maximum, count] = [0, 0, 0];
  };
  const push = (samples: Float32Array) => {
    for (const sample of samples) {
      if (sample < minimum) minimum = sample;
      if (sample > maximum) maximum = sample;
      count += 1;
      if (count === baseSamplesPerPeak) close();
    }
  };
  const finish = () => {
    if (count > 0) close();
    const base = {
      samplesPerPeak: baseSamplesPerPeak,
      minimums: minimums.toArray(),
      maximums: maximums.toArray(),
    };
    return addCoarserLevels([base]);
  };
  return { push, finish };
};

export type { PeakLevel };
export default createPeakBuilder;
