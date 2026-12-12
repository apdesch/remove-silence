import { describe, expect, it } from "vitest";

import planGapFades from "@/lib/export/planGapFades";

const pal = { rate: { numerator: 25, denominator: 1 }, sampleRate: 48_000 };

const ntsc = {
  rate: { numerator: 30_000, denominator: 1001 },
  sampleRate: 48_000,
};

describe("planGapFades", () => {
  it("fades into and out of every gap over two frames", () => {
    const kept = [{ start: 10, end: 40 }, { start: 45, end: 60 }];
    expect(planGapFades(kept, pal)).toEqual([
      { role: "mute", end: 15_360 },
      { role: "fadeIn", end: 19_200 },
      { role: "kept", end: 76_800 },
      { role: "fadeOut", end: 80_640 },
      { role: "mute", end: 82_560 },
      { role: "fadeIn", end: 86_400 },
      { role: "kept", end: 115_200 },
      { role: "fadeOut", end: 119_040 },
      { role: "mute", end: null },
    ]);
  });

  it("has no silent middle in a gap of exactly four frames", () => {
    const kept = [{ start: 0, end: 10 }, { start: 14, end: 20 }];
    expect(planGapFades(kept, pal)).toEqual([
      { role: "kept", end: 19_200 },
      { role: "fadeOut", end: 23_040 },
      { role: "fadeIn", end: 26_880 },
      { role: "kept", end: 38_400 },
      { role: "fadeOut", end: 42_240 },
      { role: "mute", end: null },
    ]);
  });

  it("mutes a gap under four frames, with no room to fade", () => {
    const kept = [{ start: 0, end: 10 }, { start: 13, end: 20 }];
    expect(planGapFades(kept, pal).slice(0, 3)).toEqual([
      { role: "kept", end: 19_200 },
      { role: "mute", end: 24_960 },
      { role: "kept", end: 38_400 },
    ]);
  });

  it("lands on each frame's first sample at 29.97", () => {
    const kept = [{ start: 0, end: 20 }, { start: 30, end: 40 }];
    expect(planGapFades(kept, ntsc).slice(0, 4)).toEqual([
      { role: "kept", end: 32_032 },
      { role: "fadeOut", end: 35_236 },
      { role: "mute", end: 44_845 },
      { role: "fadeIn", end: 48_048 },
    ]);
  });
});
