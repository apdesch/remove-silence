import { describe, expect, it } from "vitest";

import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";
import selectPeakLevel from "@/lib/waveform/selectPeakLevel";

const samplesPerPeak = 80;

describe("selectPeakLevel", () => {
  const levels = buildPeakPyramid(new Float32Array(samplesPerPeak * 16));

  it("picks the coarsest level still detailed enough", () => {
    expect(selectPeakLevel(levels, 350)?.samplesPerPeak).toBe(320);
    expect(selectPeakLevel(levels, 640)?.samplesPerPeak).toBe(640);
  });

  it("falls back to the finest level when zoomed in past it", () => {
    expect(selectPeakLevel(levels, 20)?.samplesPerPeak).toBe(80);
  });
});
