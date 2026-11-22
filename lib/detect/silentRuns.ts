import { DEFAULT_WINDOW_SECONDS } from "./levels";

type SilentRun = Readonly<{ start: number; end: number }>;
type SilentRunSettings = Readonly<{
  thresholdDb: number;
  minimumSeconds: number;
  windowSeconds?: number;
}>;
type WindowRun = Readonly<{ startWindow: number; endWindow: number }>;

const FLOAT_TOLERANCE = 1e-6;

const findSilenceEdges = (levels: Float32Array, thresholdDb: number) => {
  const isSilent = Array.from(levels, (level) => level < thresholdDb);
  const isEdge = (index: number) => {
    return (isSilent[index] ?? false) !== (isSilent[index - 1] ?? false);
  };
  return Array.from({ length: isSilent.length + 1 }, (_, index) => index)
    .filter(isEdge);
};

const pairEdges = (edges: readonly number[]): readonly WindowRun[] => {
  return edges.flatMap((edge, index) => {
    if (index % 2 !== 0) return [];
    return [{
      startWindow: edge,
      endWindow: edges[index + 1] ?? edge
    }];
  });
};

const areSettingsValid = (settings: SilentRunSettings) => {
  const { thresholdDb, minimumSeconds, windowSeconds } = settings;
  return (
    Number.isFinite(thresholdDb) &&
    Number.isFinite(minimumSeconds) &&
    (windowSeconds === undefined || windowSeconds > 0)
  );
};

const findSilentRuns = (levels: Float32Array, settings: SilentRunSettings) => {
  if (!areSettingsValid(settings)) return [];
  const { thresholdDb, minimumSeconds } = settings;
  const windowSeconds = settings.windowSeconds ?? DEFAULT_WINDOW_SECONDS;
  const windowsNeeded = minimumSeconds / windowSeconds - FLOAT_TOLERANCE;
  const minimumWindows = Math.max(1, Math.ceil(windowsNeeded));
  const toSeconds = ({ startWindow, endWindow }: WindowRun): SilentRun => ({
    start: startWindow * windowSeconds,
    end: endWindow * windowSeconds
  });
  const isLongEnough = ({ startWindow, endWindow }: WindowRun) => {
    return endWindow - startWindow >= minimumWindows;
  };
  return pairEdges(findSilenceEdges(levels, thresholdDb))
    .filter(isLongEnough)
    .map(toSeconds);
};

export type { SilentRun };
export default findSilentRuns;
