import { describe, expect, it } from "vitest";

import readSample from "@/lib/tape/readSample";

const chunk = Float32Array.from([0, 1, 0.5, -0.5]);

describe("readSample", () => {
  it("reads stored samples exactly", () => {
    expect(readSample(chunk, 1)).toBe(1);
    expect(readSample(chunk, 3)).toBe(-0.5);
  });

  it("interpolates between neighbors", () => {
    expect(readSample(chunk, 0.25)).toBeCloseTo(0.25);
    expect(readSample(chunk, 2.5)).toBeCloseTo(0);
  });

  it("holds the last sample past the end and rises from silence before", () => {
    expect(readSample(chunk, 3.5)).toBe(-0.5);
    expect(readSample(chunk, 9)).toBe(0);
    expect(readSample(Float32Array.from([0.8]), -0.5)).toBeCloseTo(0.4);
  });
});
