import { describe, expect, it } from "vitest";

import findSilentColumns from "@/lib/waveform/findSilentColumns";

describe("findSilentColumns", () => {
  it("marks columns that start inside a silence, in any order", () => {
    const silences = [
      { start: 60, end: 80 },
      { start: 10, end: 30 },
    ];
    const columns = { first: 0, count: 10, framesPerColumn: 10 };
    expect([...findSilentColumns(silences, columns)]).toEqual([
      0, 1, 1, 0, 0, 0, 1, 1, 0, 0,
    ]);
  });

  it("counts columns from the first one asked for", () => {
    const silences = [{ start: 100, end: 115 }];
    const columns = { first: 18, count: 5, framesPerColumn: 5.5 };
    expect([...findSilentColumns(silences, columns)]).toEqual([0, 1, 1, 0, 0]);
  });

  it("gives no silent columns without silences", () => {
    const columns = { first: 0, count: 3, framesPerColumn: 1 };
    expect([...findSilentColumns([], columns)]).toEqual([0, 0, 0]);
  });
});
