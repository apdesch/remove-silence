import { describe, expect, it } from "vitest";

import tapeStep from "@/lib/tape/tapeStep";

describe("tapeStep", () => {
  it("is the rate on a 48 kHz device", () => {
    expect(tapeStep(-2, 48_000)).toBe(-2);
  });

  it("takes bigger steps on a 44.1 kHz device", () => {
    expect(tapeStep(1, 44_100)).toBeCloseTo(48_000 / 44_100, 12);
  });
});
