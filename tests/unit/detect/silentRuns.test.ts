import { describe, expect, it } from "vitest";
import findSilentRuns from "@/lib/detect/silentRuns";

const LOUD = -10;
const QUIET = -60;
const settings = {
  thresholdDb: -40,
  minimumSeconds: 0.02,
  windowSeconds: 0.01
};

const levelsOf = (pattern: string) => {
  return Float32Array.from(pattern, (symbol) => {
    return symbol === "_" ? QUIET : LOUD;
  });
};

const roundSeconds = (seconds: number) => Number(seconds.toFixed(6));

const runsFor = (pattern: string, overrides = {}) => {
  const runs = findSilentRuns(levelsOf(pattern), {
    ...settings,
    ...overrides
  });
  return runs.map(({ start, end }) => ({
    start: roundSeconds(start),
    end: roundSeconds(end)
  }));
};

describe("findSilentRuns", () => {
  it("finds a silent run between speech", () => {
    expect(runsFor("##___#")).toEqual([{
      start: 0.02,
      end: 0.05
    }]);
  });

  it("drops runs shorter than the minimum", () => {
    expect(runsFor("##_##__#")).toHaveLength(1);
  });

  it("keeps runs exactly at the minimum despite float rounding", () => {
    const pattern = `#${"_".repeat(24)}#`;
    expect(runsFor(pattern, { minimumSeconds: 0.24 })).toHaveLength(1);
  });

  it("finds runs at the very start and end", () => {
    expect(runsFor("__##__")).toEqual([
      {
        start: 0,
        end: 0.02
      },
      {
        start: 0.04,
        end: 0.06
      }
    ]);
  });

  it("treats a level equal to the threshold as sound", () => {
    const atThreshold = Float32Array.from([-40, -40, -40]);
    expect(findSilentRuns(atThreshold, settings)).toEqual([]);
  });

  it("handles all-silent and all-loud audio", () => {
    expect(runsFor("____")).toEqual([{
      start: 0,
      end: 0.04
    }]);
    expect(runsFor("####")).toEqual([]);
    expect(runsFor("")).toEqual([]);
  });

  it("returns no runs for invalid settings", () => {
    expect(runsFor("#__#", { thresholdDb: Number.NaN })).toEqual([]);
    expect(runsFor("#__#", { windowSeconds: 0 })).toEqual([]);
  });
});
