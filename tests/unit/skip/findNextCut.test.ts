import { describe, expect, it } from "vitest";

import findNextCut from "@/lib/skip/findNextCut";

const film = { numerator: 24000, denominator: 1001 };

// Silences at frames 240–480 and 720–960 removed.
const ranges = [
  { start: 0, end: 240 },
  { start: 480, end: 720 },
  { start: 960, end: 1200 },
];

describe("findNextCut", () => {
  it("gives the cut ahead at its exact frames' times", () => {
    expect(findNextCut(ranges, 0, film)).toEqual({ end: 10.01, target: 20.02 });
    expect(findNextCut(ranges, 239, film)?.target).toBe(20.02);
    expect(findNextCut(ranges, 480, film)).toEqual({
      end: 30.03,
      target: 40.04,
    });
  });

  it("gives none inside a removed part or after the last cut", () => {
    expect(findNextCut(ranges, 240, film)).toBeNull();
    expect(findNextCut(ranges, 479, film)).toBeNull();
    expect(findNextCut(ranges, 960, film)).toBeNull();
    expect(findNextCut(ranges, 1200, film)).toBeNull();
    expect(findNextCut([], 0, film)).toBeNull();
  });

  it("gives none where two clips touch", () => {
    const touching = [
      { start: 0, end: 240 },
      { start: 240, end: 480 },
    ];
    expect(findNextCut(touching, 10, film)).toBeNull();
  });
});
