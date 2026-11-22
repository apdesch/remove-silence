import { DEFAULT_WINDOW_SECONDS } from "./levels";

type SilentRun = Readonly<{ start: number; end: number }>;
type SilentRunSettings = Readonly<{
  thresholdDb: number;
  minimumSeconds: number;
  windowSeconds?: number;
}>;
type WindowRun = Readonly<{ startWindow: number; endWindow: number }>;

const FLOAT_TOLERANCE = 1e-6;

const openRun = (windowIndex: number) => {
  return {
    startWindow: windowIndex,
    endWindow: windowIndex + 1
  };
};

const findWindowRuns = (levels: Float32Array, thresholdDb: number) => {
  const runs: ReturnType<typeof openRun>[] = [];
  for (const [index, level] of levels.entries()) {
    if (level >= thresholdDb) continue;
    const currentRun = runs.at(-1);
    if (currentRun?.endWindow === index) currentRun.endWindow = index + 1;
    else runs.push(openRun(index));
  }
  return runs as readonly WindowRun[];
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
  return findWindowRuns(levels, thresholdDb)
    .filter(isLongEnough)
    .map(toSeconds);
};

export type { SilentRun };
export default findSilentRuns;
