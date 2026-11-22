const SILENCE_FLOOR_DB = -120;
const DEFAULT_WINDOW_SECONDS = 0.01;

const toDecibels = (rms: number) => (rms > 0 ? Math.max(20 * Math.log10(rms), SILENCE_FLOOR_DB) : SILENCE_FLOOR_DB);

const rmsOfRange = (samples: Float32Array, start: number, end: number) => {
  // eslint-disable-next-line functional/no-let -- hot path: sum of squares over every PCM sample
  let sumOfSquares = 0;
  // eslint-disable-next-line functional/no-loop-statements, functional/no-let -- hot path: ~57M samples per hour at 16 kHz
  for (let index = start; index < end; index += 1) sumOfSquares += (samples[index] ?? 0) ** 2;
  return Math.sqrt(sumOfSquares / (end - start));
};

const computeWindowLevels = (samples: Float32Array, sampleRate: number, windowSeconds = DEFAULT_WINDOW_SECONDS) => {
  const windowSize = Math.round(sampleRate * windowSeconds);
  if (!Number.isFinite(windowSize) || windowSize < 1) return new Float32Array(0);
  const windowCount = Math.ceil(samples.length / windowSize);
  return Float32Array.from({ length: windowCount }, (_, windowIndex) => {
    const start = windowIndex * windowSize;
    return toDecibels(rmsOfRange(samples, start, Math.min(start + windowSize, samples.length)));
  });
};

export { DEFAULT_WINDOW_SECONDS, SILENCE_FLOOR_DB, computeWindowLevels };
