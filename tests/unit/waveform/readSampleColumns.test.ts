import { describe, expect, it } from "vitest";

import readSampleColumns from "@/lib/waveform/readSampleColumns";

const samples = new Float32Array([0, 0.5, -0.25, 1, -1, 0, 0.2, 0.4, 0]);

describe("readSampleColumns", () => {
  it("takes each column's lowest and highest point, edges shared", () => {
    // Column 0 runs from sample 0 to sample 4 and column 1 from 4 to 8:
    // the sample on the edge belongs to both, so the shapes join.
    const columns = readSampleColumns(samples, {
      start: 0,
      samplesPerColumn: 4,
    }, 2);
    expect([...(columns?.minimums ?? [])]).toEqual([-1, -1]);
    expect([...(columns?.maximums ?? [])]).toEqual([1, 0.4].map(Math.fround));
  });

  it("draws the line between samples when a column is narrower", () => {
    // Quarter-sample columns from sample 1 (0.5) toward sample 2 (−0.25).
    const columns = readSampleColumns(samples, {
      start: 1,
      samplesPerColumn: 0.25,
    }, 2);
    expect(columns?.maximums[0]).toBeCloseTo(0.5);
    expect(columns?.minimums[0]).toBeCloseTo(0.3125);
    expect(columns?.maximums[1]).toBeCloseTo(0.3125);
    expect(columns?.minimums[1]).toBeCloseTo(0.125);
  });

  it("counts the line at a column's edges, not only whole samples", () => {
    // From 2.5 to 3.5: no whole sample but 3, edges halfway along lines.
    const columns = readSampleColumns(samples, {
      start: 2.5,
      samplesPerColumn: 1,
    }, 1);
    expect(columns?.minimums[0]).toBeCloseTo(0);
    expect(columns?.maximums[0]).toBeCloseTo(1);
  });

  it("is null when the samples don't cover every column", () => {
    const grid = { start: 6, samplesPerColumn: 2 };
    expect(readSampleColumns(samples, grid, 2)).toBeNull();
    expect(readSampleColumns(samples, { ...grid, start: -1 }, 1)).toBeNull();
  });

  it("draws past the last sample flat when the samples end the file", () => {
    const grid = { start: 6, samplesPerColumn: 2, endsFile: true };
    const columns = readSampleColumns(samples, grid, 2);
    expect([...(columns?.maximums ?? [])]).toEqual([0.4, 0].map(Math.fround));
    expect([...(columns?.minimums ?? [])]).toEqual([0, 0]);
  });
});
