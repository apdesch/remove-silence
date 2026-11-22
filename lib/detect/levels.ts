const SILENCE_FLOOR_DB = -120;
const DEFAULT_WINDOW_SECONDS = 0.01;

const toDecibels = (rms: number) => {
  if (rms <= 0) return SILENCE_FLOOR_DB;
  return Math.max(20 * Math.log10(rms), SILENCE_FLOOR_DB);
};

const rmsOfRange = (samples: Float32Array, start: number, end: number) => {
  // eslint-disable-next-line functional/no-let -- hot path over every sample
  let sum = 0;
  // eslint-disable-next-line functional/no-loop-statements -- ~57M samples/hour
  for (const sample of samples.subarray(start, end)) sum += sample * sample;
  return Math.sqrt(sum / (end - start));
};

const computeWindowLevels = (
  samples: Float32Array,
  sampleRate: number,
  windowSeconds = DEFAULT_WINDOW_SECONDS,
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

export { DEFAULT_WINDOW_SECONDS, SILENCE_FLOOR_DB, computeWindowLevels };
