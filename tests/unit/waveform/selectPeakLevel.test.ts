import { describe, expect, it } from "vitest";

import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";
import selectPeakLevel from "@/lib/waveform/selectPeakLevel";

const samplesPerPeak = 160;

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
