import { describe, expect, it } from "vitest";

import findSilentBars from "@/lib/waveform/findSilentBars";

describe("findSilentBars", () => {
  it("marks bars that start inside a silence, in any order", () => {
    const silences = [
      { start: 60, end: 80 },
      { start: 10, end: 30 },
    ];
    const bars = { first: 0, count: 10, framesPerBar: 10 };
    expect([...findSilentBars(silences, bars)]).toEqual([
      0, 1, 1, 0, 0, 0, 1, 1, 0, 0,
    ]);
  });

  it("counts bars from the first one asked for", () => {
    const silences = [{ start: 100, end: 115 }];
    const bars = { first: 18, count: 5, framesPerBar: 5.5 };
    expect([...findSilentBars(silences, bars)]).toEqual([0, 1, 1, 0, 0]);
  });

  it("gives no silent bars without silences", () => {
    const bars = { first: 0, count: 3, framesPerBar: 1 };
    expect([...findSilentBars([], bars)]).toEqual([0, 0, 0]);
  });
});
