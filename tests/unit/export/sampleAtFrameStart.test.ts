import { describe, expect, it } from "vitest";

import sampleAtFrameStart from "@/lib/export/sampleAtFrameStart";

const ntsc = { numerator: 30000, denominator: 1001 };

describe("sampleAtFrameStart", () => {
  it("rounds 29.97 frame starts up to the next whole sample", () => {
    // Frame 163 starts at sample 261,060.8.
    expect(sampleAtFrameStart(163, ntsc, 48_000)).toBe(261_061);
    expect(sampleAtFrameStart(10, ntsc, 48_000)).toBe(16_016);
  });

  it("lands exactly on whole-sample frame starts", () => {
    const pal = { numerator: 25, denominator: 1 };
    expect(sampleAtFrameStart(1, pal, 48_000)).toBe(1920);
  });

  it("reads audio-only hundredths at any sample rate", () => {
    const hundredths = { numerator: 100, denominator: 1 };
    expect(sampleAtFrameStart(3, hundredths, 44_100)).toBe(1323);
  });

  it("stays exact on a long file", () => {
    // Ten hours at 29.97, where a float product drifts.
    expect(sampleAtFrameStart(1_078_920, ntsc, 48_000)).toBe(1_727_998_272);
  });
});
