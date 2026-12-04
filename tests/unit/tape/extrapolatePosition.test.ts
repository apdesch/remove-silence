import { describe, expect, it } from "vitest";

import extrapolatePosition from "@/lib/tape/extrapolatePosition";

describe("extrapolatePosition", () => {
  it("moves at the rate since the last report", () => {
    const anchor = { position: 96_000, rate: -1, at: 1000 };
    expect(extrapolatePosition(anchor, 1250)).toBe(84_000);
    expect(extrapolatePosition({ ...anchor, rate: 2 }, 1500)).toBe(144_000);
  });

  it("never goes before the start of the file", () => {
    const anchor = { position: 100, rate: -1, at: 0 };
    expect(extrapolatePosition(anchor, 1000)).toBe(0);
  });
});
