import defaultWindowSeconds from "./defaultWindowSeconds";

type SilentRun = Readonly<{ start: number; end: number }>;

type SilentRunSettings = Readonly<{
  thresholdDb: number;
  minimumSeconds: number;
  windowSeconds?: number;
}>;

type WindowRun = Readonly<{ startWindow: number; endWindow: number }>;

const floatTolerance = 1e-6;

type OpenRun = { startWindow: number; endWindow: number };

const openRun = (windowIndex: number): OpenRun => {
  return { startWindow: windowIndex, endWindow: windowIndex + 1 };
};

const findWindowRuns = (
  levels: Float32Array,
  thresholdDb: number,
): readonly WindowRun[] => {
  const runs: OpenRun[] = [];
  for (const [index, level] of levels.entries()) {
    if (level >= thresholdDb) continue;
    const currentRun = runs.at(-1);
    if (currentRun?.endWindow === index) currentRun.endWindow = index + 1;
    else runs.push(openRun(index));
  }
  return runs;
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
  const windowSeconds = settings.windowSeconds ?? defaultWindowSeconds;
  const windowsNeeded = minimumSeconds / windowSeconds - floatTolerance;
  const minimumWindows = Math.max(1, Math.ceil(windowsNeeded));
  const toSeconds = ({ startWindow, endWindow }: WindowRun): SilentRun => ({
    start: startWindow * windowSeconds,
    end: endWindow * windowSeconds,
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
