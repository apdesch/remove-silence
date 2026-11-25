import { describe, expect, it } from "vitest";
import followPointerRate from "@/lib/tape/followPointerRate";

describe("followPointerRate", () => {
  it("covers the gap to the pointer in 50 ms", () => {
    expect(followPointerRate(12_000, 9600)).toBe(1);
    expect(followPointerRate(9600, 12_000)).toBe(-1);
  });

  it("rests when the tape has reached the pointer", () => {
    expect(followPointerRate(5000, 5000)).toBe(0);
  });

  it("stays within ±4×", () => {
    expect(followPointerRate(1_000_000, 0)).toBe(4);
    expect(followPointerRate(0, 1_000_000)).toBe(-4);
  });
});
