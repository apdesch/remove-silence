import { describe, expect, it } from "vitest";

import clampToStep from "@/lib/clampToStep";

const threshold = { minimum: -80, maximum: 0, step: 0.5 };

describe("clampToStep", () => {
  it("rounds to the nearest step", () => {
    expect(clampToStep(-40.3, threshold)).toBe(-40.5);
    expect(clampToStep(-40.2, threshold)).toBe(-40);
  });

  it("keeps values inside the range", () => {
    expect(clampToStep(12, threshold)).toBe(0);
    expect(clampToStep(-200, threshold)).toBe(-80);
  });

  it("falls back to the minimum for anything that isn't a number", () => {
    expect(clampToStep(Number.NaN, threshold)).toBe(-80);
    expect(clampToStep(Infinity, threshold)).toBe(-80);
  });
});
