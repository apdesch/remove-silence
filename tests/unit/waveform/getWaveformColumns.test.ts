import { describe, expect, it } from "vitest";
import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";
import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

const loudThenQuiet = Float32Array.from({ length: 16_000 }, (_, index) => {
  return index < 8_000 ? 0.8 : 0.1;
});

describe("getWaveformColumns", () => {
  it("gives one min/max pair per column", () => {
    const columns = getWaveformColumns(buildPeakPyramid(loudThenQuiet), 4);
    expect(columns.maximums).toHaveLength(4);
    expect(columns.maximums[0]).toBeCloseTo(0.8);
    expect(columns.maximums[3]).toBeCloseTo(0.1);
    expect(Array.from(columns.minimums)).toEqual([0, 0, 0, 0]);
  });

  it("returns empty columns when there is nothing to draw", () => {
    const columns = getWaveformColumns([], 3);
    expect(Array.from(columns.maximums)).toEqual([0, 0, 0]);
  });

  it("never returns NaN for zero or negative widths", () => {
    const peaks = buildPeakPyramid(loudThenQuiet);
    expect(getWaveformColumns(peaks, 0).maximums.length).toBe(0);
    expect(getWaveformColumns(peaks, -5).maximums.length).toBe(0);
  });

  it("reads only the part of the file a window covers", () => {
    const peaks = buildPeakPyramid(loudThenQuiet);
    const quietHalf = getWaveformColumns(peaks, 2, { start: 0.75, end: 1 });
    expect(quietHalf.maximums[0]).toBeCloseTo(0.1);
    expect(quietHalf.maximums[1]).toBeCloseTo(0.1);
  });
});
