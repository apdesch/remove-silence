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

  it("reads only the columns a grid asks for", () => {
    const peaks = buildPeakPyramid(loudThenQuiet);
    const grid = { firstColumn: 6, samplesPerColumn: 2000 };
    const quietHalf = getWaveformColumns(peaks, 2, grid);
    expect(quietHalf.maximums[0]).toBeCloseTo(0.1);
    expect(quietHalf.maximums[1]).toBeCloseTo(0.1);
  });

  it("gives a column the same value wherever reading starts", () => {
    const ramp = Float32Array.from({ length: 48_000 }, (_, index) => {
      return index / 48_000;
    });
    const peaks = buildPeakPyramid(ramp);
    const samplesPerColumn = 160;
    const fromStart = getWaveformColumns(peaks, 40, {
      firstColumn: 0,
      samplesPerColumn,
    });
    const fromLater = getWaveformColumns(peaks, 20, {
      firstColumn: 17,
      samplesPerColumn,
    });
    expect([...fromLater.maximums]).toEqual([
      ...fromStart.maximums.slice(17, 37),
    ]);
  });

  it("keeps its place in a video longer or shorter than its sound", () => {
    const peaks = buildPeakPyramid(loudThenQuiet);
    // 320 samples a column: 25 loud, 25 quiet, then past the sound's end.
    const { maximums } = getWaveformColumns(peaks, 60, {
      firstColumn: 0,
      samplesPerColumn: 320,
    });
    expect(maximums[24]).toBeCloseTo(0.8);
    expect(maximums[25]).toBeCloseTo(0.1);
    expect(maximums[49]).toBeCloseTo(0.1);
    expect(maximums[50]).toBe(0);
  });

  it("steps through the pairs when zoomed in past them, never blending", () => {
    const steps = Float32Array.from({ length: 160 }, (_, index) => {
      return index < 80 ? 0.2 : 0.6;
    });
    const peaks = buildPeakPyramid(steps);
    // Eight columns over two pairs: four columns sit in each pair.
    const columns = getWaveformColumns(peaks, 8);
    const maximums = Array.from(columns.maximums, (value) => {
      return Math.round(value * 1000) / 1000;
    });
    expect(maximums).toEqual([0.2, 0.2, 0.2, 0.2, 0.6, 0.6, 0.6, 0.6]);
  });
});
