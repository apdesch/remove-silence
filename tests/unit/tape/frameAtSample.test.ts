import { describe, expect, it } from "vitest";

import frameAtSample from "@/lib/tape/frameAtSample";

const ntsc = { numerator: 30_000, denominator: 1001 };
const pal = { numerator: 25, denominator: 1 };

describe("frameAtSample", () => {
  it("changes frame exactly on the frame's first sample", () => {
    // Frame 1 at 25 fps starts at 0.04 s, sample 1,920.
    expect(frameAtSample(1919, pal)).toBe(0);
    expect(frameAtSample(1920, pal)).toBe(1);
    // Frame 1 at 29.97 fps starts at sample 1,601.6.
    expect(frameAtSample(1601, ntsc)).toBe(0);
    expect(frameAtSample(1602, ntsc)).toBe(1);
  });

  it("uses the whole sample being played for a fractional position", () => {
    expect(frameAtSample(1919.99, pal)).toBe(0);
  });

  it("stays exact an hour in at 29.97 fps", () => {
    // 107,892 frames is 01:00:00;00 in drop-frame, 3,600.36 s.
    expect(frameAtSample(172_800_000, ntsc)).toBe(107_892);
  });
});
