import { describe, expect, it } from "vitest";

import startsApart from "@/lib/media/playback/startsApart";

const ntsc = { frameRate: { numerator: 30_000, denominator: 1001 } };

const isApart = (offsetSamples: number, sampleRate = 48_000) => {
  return startsApart({ audio: { sampleRate, offsetSamples }, video: ntsc });
};

describe("startsApart", () => {
  it("is true from one frame apart, either way round", () => {
    // A 29.97 fps frame is 1,601.6 samples long.
    expect(isApart(1602)).toBe(true);
    expect(isApart(-1602)).toBe(true);
    expect(isApart(1601)).toBe(false);
    expect(isApart(-1601)).toBe(false);
    expect(isApart(0)).toBe(false);
  });

  it("is false without a video", () => {
    const audio = { sampleRate: 48_000, offsetSamples: 24_000 };
    expect(startsApart({ audio, video: null })).toBe(false);
  });
});
