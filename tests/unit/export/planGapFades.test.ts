import { describe, expect, it } from "vitest";

import planGapFades from "@/lib/export/planGapFades";

const pal = { rate: { numerator: 25, denominator: 1 }, sampleRate: 48_000 };

const ntsc = {
  rate: { numerator: 30_000, denominator: 1001 },
  sampleRate: 48_000,
};

describe("planGapFades", () => {
  it("fades into and out of every gap over one frame", () => {
    const kept = [{ start: 10, end: 40 }, { start: 43, end: 60 }];
    expect(planGapFades(kept, pal)).toEqual([
      { role: "mute", end: 17_280 },
      { role: "fadeIn", end: 19_200 },
      { role: "kept", end: 76_800 },
      { role: "fadeOut", end: 78_720 },
      { role: "mute", end: 80_640 },
      { role: "fadeIn", end: 82_560 },
      { role: "kept", end: 115_200 },
      { role: "fadeOut", end: 117_120 },
      { role: "mute", end: null },
    ]);
  });

  it("has no silent middle in a gap of exactly two frames", () => {
    const kept = [{ start: 0, end: 10 }, { start: 12, end: 20 }];
    expect(planGapFades(kept, pal)).toEqual([
      { role: "kept", end: 19_200 },
      { role: "fadeOut", end: 21_120 },
      { role: "fadeIn", end: 23_040 },
      { role: "kept", end: 38_400 },
      { role: "fadeOut", end: 40_320 },
      { role: "mute", end: null },
    ]);
  });

  it("mutes a 1-frame gap as before, with no room to fade", () => {
    const kept = [{ start: 0, end: 10 }, { start: 11, end: 20 }];
    expect(planGapFades(kept, pal).slice(0, 3)).toEqual([
      { role: "kept", end: 19_200 },
      { role: "mute", end: 21_120 },
      { role: "kept", end: 38_400 },
    ]);
  });

  it("lands on each frame's first sample at 29.97", () => {
    const kept = [{ start: 0, end: 20 }, { start: 30, end: 40 }];
    expect(planGapFades(kept, ntsc).slice(0, 4)).toEqual([
      { role: "kept", end: 32_032 },
      { role: "fadeOut", end: 33_634 },
      { role: "mute", end: 46_447 },
      { role: "fadeIn", end: 48_048 },
    ]);
  });
});
