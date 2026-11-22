import { describe, expect, it } from "vitest";
import findSilentRuns from "@/lib/detect/silentRuns";

const LOUD = -10;
const QUIET = -60;
const settings = { thresholdDb: -40, minimumSeconds: 0.02, windowSeconds: 0.01 };

const levelsOf = (pattern: string) => Float32Array.from(pattern, (symbol) => (symbol === "_" ? QUIET : LOUD));

const roundRuns = (runs: readonly { start: number; end: number }[]) =>
  runs.map(({ start, end }) => ({ start: Number(start.toFixed(6)), end: Number(end.toFixed(6)) }));

describe("findSilentRuns", () => {
  it("finds a silent run between speech", () => {
    expect(roundRuns(findSilentRuns(levelsOf("##___#"), settings))).toEqual([{ start: 0.02, end: 0.05 }]);
  });

  it("drops runs shorter than the minimum", () => {
    expect(findSilentRuns(levelsOf("##_##__#"), settings)).toHaveLength(1);
  });

  it("keeps runs exactly at the minimum despite float rounding", () => {
    const runs = findSilentRuns(levelsOf("#" + "_".repeat(24) + "#"), { ...settings, minimumSeconds: 0.24 });
    expect(runs).toHaveLength(1);
  });

  it("finds runs at the very start and end", () => {
    expect(roundRuns(findSilentRuns(levelsOf("__##__"), settings))).toEqual([
      { start: 0, end: 0.02 },
      { start: 0.04, end: 0.06 },
    ]);
  });

  it("treats a level equal to the threshold as sound", () => {
    expect(findSilentRuns(Float32Array.from([-40, -40, -40]), settings)).toEqual([]);
  });

  it("handles all-silent and all-loud audio", () => {
    expect(roundRuns(findSilentRuns(levelsOf("____"), settings))).toEqual([{ start: 0, end: 0.04 }]);
    expect(findSilentRuns(levelsOf("####"), settings)).toEqual([]);
    expect(findSilentRuns(new Float32Array(0), settings)).toEqual([]);
  });

  it("returns no runs for invalid settings", () => {
    expect(findSilentRuns(levelsOf("#__#"), { ...settings, thresholdDb: Number.NaN })).toEqual([]);
    expect(findSilentRuns(levelsOf("#__#"), { ...settings, windowSeconds: 0 })).toEqual([]);
  });
});
