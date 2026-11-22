import { DEFAULT_WINDOW_SECONDS } from "./levels";

type SilentRun = Readonly<{ start: number; end: number }>;
type SilentRunSettings = Readonly<{ thresholdDb: number; minimumSeconds: number; windowSeconds?: number }>;

const FLOAT_TOLERANCE = 1e-6;

const findSilenceEdges = (levels: Float32Array, thresholdDb: number) => {
  const isSilent = Array.from(levels, (level) => level < thresholdDb);
  return Array.from({ length: isSilent.length + 1 }, (_, index) => index).filter(
    (index) => (isSilent[index] ?? false) !== (isSilent[index - 1] ?? false),
  );
};

const pairEdges = (edges: readonly number[]) =>
  edges.flatMap((edge, index) => (index % 2 === 0 ? [{ startWindow: edge, endWindow: edges[index + 1] ?? edge }] : []));

const findSilentRuns = (levels: Float32Array, settings: SilentRunSettings): readonly SilentRun[] => {
  const { thresholdDb, minimumSeconds, windowSeconds = DEFAULT_WINDOW_SECONDS } = settings;
  if (!Number.isFinite(thresholdDb) || !Number.isFinite(minimumSeconds) || !(windowSeconds > 0)) return [];
  const minimumWindows = Math.max(1, Math.ceil(minimumSeconds / windowSeconds - FLOAT_TOLERANCE));
  return pairEdges(findSilenceEdges(levels, thresholdDb))
    .filter(({ startWindow, endWindow }) => endWindow - startWindow >= minimumWindows)
    .map(({ startWindow, endWindow }) => ({ start: startWindow * windowSeconds, end: endWindow * windowSeconds }));
};

export type { SilentRun };
export default findSilentRuns;
