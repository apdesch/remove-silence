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
    const grid = { firstColumn: 6, columnShare: 1 / 8 };
    const quietHalf = getWaveformColumns(peaks, 2, grid);
    expect(quietHalf.maximums[0]).toBeCloseTo(0.1);
    expect(quietHalf.maximums[1]).toBeCloseTo(0.1);
  });

  it("gives a column the same value wherever reading starts", () => {
    const ramp = Float32Array.from({ length: 48_000 }, (_, index) => {
      return index / 48_000;
    });
    const peaks = buildPeakPyramid(ramp);
    const columnShare = 1 / 300;
    const fromStart = getWaveformColumns(peaks, 40, {
      firstColumn: 0,
      columnShare,
    });
    const fromLater = getWaveformColumns(peaks, 20, {
      firstColumn: 17,
      columnShare,
    });
    expect([...fromLater.maximums]).toEqual([
      ...fromStart.maximums.slice(17, 37),
    ]);
  });

  it("blends the two pairs around a column when zoomed in past them", () => {
    const steps = Float32Array.from({ length: 160 }, (_, index) => {
      return index < 80 ? 0.2 : 0.6;
    });
    const peaks = buildPeakPyramid(steps);
    // Eight columns over two pairs: each column's center sits a quarter pair
    // further on, so between the pairs' centers the shape rises from the
    // first pair's 0.2 to the second's 0.6, and holds past them.
    const columns = getWaveformColumns(peaks, 8);
    const maximums = Array.from(columns.maximums, (value) => {
      return Math.round(value * 1000) / 1000;
    });
    expect(maximums).toEqual([0.2, 0.2, 0.25, 0.35, 0.45, 0.55, 0.6, 0.6]);
  });
});
