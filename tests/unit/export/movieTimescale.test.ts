import { describe, expect, it } from "vitest";

import movieTimescale from "@/lib/export/movieTimescale";

describe("movieTimescale", () => {
  it("finds a clock both the frame rate and sample rate divide into", () => {
    const ntsc = { numerator: 30000, denominator: 1001 };
    expect(movieTimescale(ntsc, 48_000)).toBe(240_000);
    expect(movieTimescale(ntsc, 44_100)).toBe(4_410_000);
  });

  it("is the sample rate when the frame rate already divides into it", () => {
    const pal = { numerator: 25, denominator: 1 };
    expect(movieTimescale(pal, 48_000)).toBe(48_000);
  });

  it("is the sample rate when a file couldn't hold the exact clock", () => {
    const average = { numerator: 768_743_749, denominator: 12_816_375 };
    expect(movieTimescale(average, 48_000)).toBe(48_000);
  });
});
