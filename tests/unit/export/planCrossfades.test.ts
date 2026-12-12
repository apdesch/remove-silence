import { describe, expect, it } from "vitest";

import type { Crossfades } from "@/lib/export/planCrossfades";

import planCrossfades from "@/lib/export/planCrossfades";

const pal = { rate: { numerator: 25, denominator: 1 }, sampleRate: 48_000 };

const ntsc = {
  rate: { numerator: 30_000, denominator: 1001 },
  sampleRate: 48_000,
};

const hundredths = {
  rate: { numerator: 100, denominator: 1 },
  sampleRate: 44_100,
};

// What the export plays: every body, plus each blend once.
const playedSamples = ({ bodies, blends }: Crossfades) => {
  const lengths = bodies.reduce((sum, { start, end }) => sum + end - start, 0);
  return blends.reduce((sum, blend) => {
    return sum + (blend ? blend.out.end - blend.out.start : 0);
  }, lengths);
};

describe("planCrossfades", () => {
  const kept = [
    { start: 0, end: 50 },
    { start: 60, end: 100 },
    { start: 110, end: 150 },
  ];

  it("blends two frames on each side of every join at 25 fps", () => {
    expect(planCrossfades(kept, pal)).toEqual({
      bodies: [
        { start: 0, end: 92_160 },
        { start: 119_040, end: 188_160 },
        { start: 215_040, end: 288_000 },
      ],
      blends: [
        {
          out: { start: 92_160, end: 99_840 },
          into: { start: 111_360, end: 119_040 },
        },
        {
          out: { start: 188_160, end: 195_840 },
          into: { start: 207_360, end: 215_040 },
        },
      ],
    });
  });

  it("keeps the length of the kept frames exactly", () => {
    expect(playedSamples(planCrossfades(kept, pal))).toBe(130 * 1920);
  });

  // 29.97 frames are 1,601.6 samples: the two frames lent after the cut
  // have 3,204 and the two borrowed before it 3,203, on both sides alike.
  it("lands on each frame's first sample at 29.97", () => {
    const plan = planCrossfades([
      { start: 10, end: 20 },
      { start: 30, end: 40 },
    ], ntsc);
    expect(plan).toEqual({
      bodies: [
        { start: 16_016, end: 28_829 },
        { start: 51_252, end: 64_064 },
      ],
      blends: [{
        out: { start: 28_829, end: 35_236 },
        into: { start: 44_845, end: 51_252 },
      }],
    });
    expect(playedSamples(plan)).toBe(32_032);
  });

  it("counts an audio file's hundredths as its frames", () => {
    const plan = planCrossfades([
      { start: 0, end: 100 },
      { start: 150, end: 300 },
    ], hundredths);
    expect(plan.blends).toEqual([{
      out: { start: 43_218, end: 44_982 },
      into: { start: 65_268, end: 67_032 },
    }]);
    expect(playedSamples(plan)).toBe(250 * 441);
  });

  it("leaves the joins around a piece under 5 frames as plain cuts", () => {
    expect(planCrossfades([
      { start: 0, end: 10 },
      { start: 12, end: 14 },
      { start: 16, end: 20 },
    ], pal)).toEqual({
      bodies: [
        { start: 0, end: 19_200 },
        { start: 23_040, end: 26_880 },
        { start: 30_720, end: 38_400 },
      ],
      blends: [null, null],
    });
  });

  it("has nothing to blend with one piece", () => {
    expect(planCrossfades([{ start: 5, end: 10 }], pal)).toEqual({
      bodies: [{ start: 9600, end: 19_200 }],
      blends: [],
    });
  });
});
