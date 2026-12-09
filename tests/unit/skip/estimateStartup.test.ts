import { describe, expect, it } from "vitest";

import estimateStartup from "@/lib/skip/estimateStartup";

describe("estimateStartup", () => {
  it("moves halfway to what was measured", () => {
    expect(estimateStartup(0.04, 0.08)).toBeCloseTo(0.06, 6);
  });

  it("stays between none and 150 ms", () => {
    expect(estimateStartup(0.04, -1)).toBe(0);
    expect(estimateStartup(0.04, 3)).toBe(0.15);
  });
});
