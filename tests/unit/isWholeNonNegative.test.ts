import { describe, expect, it } from "vitest";

import isWholeNonNegative from "@/lib/isWholeNonNegative";

describe("isWholeNonNegative", () => {
  it("accepts zero and whole positive numbers", () => {
    expect(isWholeNonNegative(0)).toBe(true);
    expect(isWholeNonNegative(86_400)).toBe(true);
  });

  it("turns away fractions, negatives and non-numbers", () => {
    expect(isWholeNonNegative(1.5)).toBe(false);
    expect(isWholeNonNegative(-1)).toBe(false);
    expect(isWholeNonNegative(Number.NaN)).toBe(false);
    expect(isWholeNonNegative(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isWholeNonNegative(2 ** 53)).toBe(false);
  });
});
