import { describe, expect, it } from "vitest";

import smoothRate from "@/lib/tape/smoothRate";

describe("smoothRate", () => {
  it("covers 63% of the way in one time constant (30 ms)", () => {
    expect(smoothRate(0, 1, 0.03)).toBeCloseTo(1 - Math.exp(-1));
  });

  it("gives the same result however the time is split", () => {
    const inSteps = smoothRate(smoothRate(-1, 2, 0.01), 2, 0.02);
    expect(inSteps).toBeCloseTo(smoothRate(-1, 2, 0.03), 12);
  });

  it("stays put with no time and settles on the target", () => {
    expect(smoothRate(0.5, 4, 0)).toBe(0.5);
    expect(smoothRate(0.5, 4, 1)).toBeCloseTo(4, 6);
  });
});
