import { describe, expect, it } from "vitest";
import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";
import selectPeakLevel from "@/lib/waveform/selectPeakLevel";

const samplesPerPeak = 160;

const filled = (length: number, valueAt: (index: number) => number) => {
  return Float32Array.from({ length }, (_, index) => valueAt(index));
};

describe("buildPeakPyramid", () => {
  it("keeps the lowest and highest sample of every 160", () => {
    const samples = filled(samplesPerPeak * 2, (index) => {
      if (index === 10) return -0.8;
      if (index === 200) return 0.6;
      return 0.1;
    });
    const [base] = buildPeakPyramid(samples);
    expect(Array.from(base?.minimums ?? [])).toEqual([
      expect.closeTo(-0.8, 5),
      0,
    ]);
    expect(Array.from(base?.maximums ?? [])).toEqual([
      expect.closeTo(0.1, 5),
      expect.closeTo(0.6, 5),
    ]);
  });

  it("measures a trailing partial bucket on its own samples", () => {
    const samples = filled(samplesPerPeak + 10, (index) => {
      return index >= samplesPerPeak ? 0.5 : 0;
    });
    const [base] = buildPeakPyramid(samples);
    expect(base?.maximums).toHaveLength(2);
    expect(base?.maximums[1]).toBeCloseTo(0.5, 5);
  });

  it("halves each level until one peak is left", () => {
    const levels = buildPeakPyramid(new Float32Array(samplesPerPeak * 10));
    const sizes = levels.map((level) => level.minimums.length);
    const spans = levels.map((level) => level.samplesPerPeak);
    expect(sizes).toEqual([10, 5, 3, 2, 1]);
    expect(spans).toEqual([160, 320, 640, 1280, 2560]);
  });

  it("combines neighbours when halving", () => {
    const samples = filled(samplesPerPeak * 2, (index) => {
      return index < samplesPerPeak ? -0.3 : 0.7;
    });
    const [, coarser] = buildPeakPyramid(samples);
    expect(coarser?.minimums[0]).toBeCloseTo(-0.3, 5);
    expect(coarser?.maximums[0]).toBeCloseTo(0.7, 5);
  });

  it("handles empty audio", () => {
    const levels = buildPeakPyramid(new Float32Array(0));
    expect(levels).toHaveLength(1);
    expect(levels[0]?.minimums).toHaveLength(0);
  });
});

describe("selectPeakLevel", () => {
  const levels = buildPeakPyramid(new Float32Array(samplesPerPeak * 16));

  it("picks the coarsest level still detailed enough", () => {
    expect(selectPeakLevel(levels, 700)?.samplesPerPeak).toBe(640);
    expect(selectPeakLevel(levels, 1280)?.samplesPerPeak).toBe(1280);
  });

  it("falls back to the finest level when zoomed in past it", () => {
    expect(selectPeakLevel(levels, 20)?.samplesPerPeak).toBe(160);
  });
});
