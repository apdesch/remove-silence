import { describe, expect, it } from "vitest";

import frameAtSample from "@/lib/tape/frameAtSample";
import sampleAtFrameMiddle from "@/lib/tape/sampleAtFrameMiddle";

const rates = {
  film: { numerator: 24_000, denominator: 1001 },
  pal: { numerator: 25, denominator: 1 },
  ntsc: { numerator: 30_000, denominator: 1001 },
  audio: { numerator: 100, denominator: 1 },
};

describe("sampleAtFrameMiddle", () => {
  it("gives exact samples at 48 kHz", () => {
    expect(sampleAtFrameMiddle(0, rates.film)).toBe(1001);
    expect(sampleAtFrameMiddle(10, rates.pal)).toBe(20_160);
    expect(sampleAtFrameMiddle(0, rates.ntsc)).toBe(800);
    expect(sampleAtFrameMiddle(107_892, rates.ntsc)).toBe(172_800_628);
    expect(sampleAtFrameMiddle(3, rates.audio)).toBe(1680);
  });

  it("lands back on its own frame for two hours of frames", () => {
    for (const rate of Object.values(rates)) {
      const twoHours = Math.ceil((7200 * rate.numerator) / rate.denominator);
      for (let frame = 0; frame <= twoHours; frame += 997) {
        expect(frameAtSample(sampleAtFrameMiddle(frame, rate), rate))
          .toBe(frame);
      }
    }
  });
});
