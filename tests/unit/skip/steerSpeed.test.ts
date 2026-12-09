import { describe, expect, it } from "vitest";

import steerSpeed from "@/lib/skip/steerSpeed";

describe("steerSpeed", () => {
  it("keeps the speed when the players agree", () => {
    expect(steerSpeed(1, 0)).toBe(1);
    expect(steerSpeed(1.5, -0.01)).toBe(1.5);
  });

  it("speeds up when behind and slows down when ahead", () => {
    expect(steerSpeed(1, 0.02)).toBeCloseTo(1.12, 6);
    expect(steerSpeed(2, -0.02)).toBeCloseTo(1.76, 6);
  });

  it("never changes the speed by more than a quarter", () => {
    expect(steerSpeed(1, 5)).toBe(1.25);
    expect(steerSpeed(1, -5)).toBe(0.75);
  });
});
