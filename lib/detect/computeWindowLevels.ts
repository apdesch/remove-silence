import defaultWindowSeconds from "./defaultWindowSeconds";

// The level that stands in for digital silence, so log10(0) never shows.
const silenceFloorDb = -120;

const toDecibels = (rms: number) => {
  if (rms <= 0) return silenceFloorDb;
  return Math.max(20 * Math.log10(rms), silenceFloorDb);
};

const rmsOfRange = (samples: Float32Array, start: number, end: number) => {
  let sum = 0;
  for (const sample of samples.subarray(start, end)) sum += sample * sample;
  return Math.sqrt(sum / (end - start));
};

const computeWindowLevels = (
  samples: Float32Array,
  sampleRate: number,
  windowSeconds = defaultWindowSeconds,
) => {
  const windowSize = Math.round(sampleRate * windowSeconds);
  const isValidSize = Number.isFinite(windowSize) && windowSize >= 1;
  if (!isValidSize) return new Float32Array(0);
  const windowCount = Math.ceil(samples.length / windowSize);
  return Float32Array.from({ length: windowCount }, (_, windowIndex) => {
    const start = windowIndex * windowSize;
    const end = Math.min(start + windowSize, samples.length);
    return toDecibels(rmsOfRange(samples, start, end));
  });
};

export default computeWindowLevels;
