import { describe, expect, it } from "vitest";

import readPeakDecibels from "@/lib/meter/readPeakDecibels";

const level = {
  samplesPerPeak: 80,
  minimums: Float32Array.from([-0.25, -1, 0]),
  maximums: Float32Array.from([0.5, 0.1, 0]),
};

describe("readPeakDecibels", () => {
  it("reads the loudest sample in dBFS", () => {
    expect(readPeakDecibels(level, 0, 1)).toBeCloseTo(-6.020_6, 4);
  });

  it("counts the negative side as loud as the positive", () => {
    expect(readPeakDecibels(level, 0, 2)).toBe(0);
  });

  it("reads digital silence as negative infinity", () => {
    expect(readPeakDecibels(level, 2, 3)).toBe(Number.NEGATIVE_INFINITY);
  });

  it("ignores peaks past either end", () => {
    expect(readPeakDecibels(level, -5, 1)).toBeCloseTo(-6.020_6, 4);
    expect(readPeakDecibels(level, 2, 99)).toBe(Number.NEGATIVE_INFINITY);
  });
});
