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

  it("blends a frame on each side of every join at 25 fps", () => {
    expect(planCrossfades(kept, pal)).toEqual({
      bodies: [
        { start: 0, end: 94_080 },
        { start: 117_120, end: 190_080 },
        { start: 213_120, end: 288_000 },
      ],
      blends: [
        {
          out: { start: 94_080, end: 97_920 },
          into: { start: 113_280, end: 117_120 },
        },
        {
          out: { start: 190_080, end: 193_920 },
          into: { start: 209_280, end: 213_120 },
        },
      ],
    });
  });

  it("keeps the length of the kept frames exactly", () => {
    expect(playedSamples(planCrossfades(kept, pal))).toBe(130 * 1920);
  });

  // 29.97 frames are 1,601.6 samples: the frame lent after the cut has
  // 1,602 and the one borrowed before it 1,601, on both sides alike.
  it("lands on each frame's first sample at 29.97", () => {
    const plan = planCrossfades([
      { start: 10, end: 20 },
      { start: 30, end: 40 },
    ], ntsc);
    expect(plan).toEqual({
      bodies: [
        { start: 16_016, end: 30_431 },
        { start: 49_650, end: 64_064 },
      ],
      blends: [{
        out: { start: 30_431, end: 33_634 },
        into: { start: 46_447, end: 49_650 },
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
      out: { start: 43_659, end: 44_541 },
      into: { start: 65_709, end: 66_591 },
    }]);
    expect(playedSamples(plan)).toBe(250 * 441);
  });

  it("leaves the joins around a piece under 3 frames as plain cuts", () => {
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
