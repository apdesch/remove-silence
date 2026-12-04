import { describe, expect, it } from "vitest";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

const fps25 = { numerator: 25, denominator: 1 };
const ntsc = { numerator: 30000, denominator: 1001 };

describe("frameAtSeconds", () => {
  it("rounds down to the frame on screen", () => {
    expect(frameAtSeconds(0.079, fps25)).toBe(1);
    expect(frameAtSeconds(1001 / 30000, ntsc)).toBe(1);
  });

  it("doesn't fall a frame short on floating-point error", () => {
    expect(frameAtSeconds(0.04, fps25)).toBe(1);
    expect(frameAtSeconds(2.05, { numerator: 100, denominator: 1 })).toBe(205);
  });
});

describe("toFramesPerSecond", () => {
  it("divides the rate exactly", () => {
    expect(toFramesPerSecond(ntsc)).toBeCloseTo(29.97003, 5);
    expect(toFramesPerSecond(fps25)).toBe(25);
  });
});
