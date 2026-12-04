import { describe, expect, it } from "vitest";

import findReverseJump from "@/lib/timeline/findReverseJump";

const ranges = [
  { start: 10, end: 20 },
  { start: 30, end: 40 },
];

describe("findReverseJump", () => {
  it("does nothing inside a played range, its end included", () => {
    expect(findReverseJump(ranges, 15)).toBeNull();
    expect(findReverseJump(ranges, 20)).toBeNull();
    expect(findReverseJump(ranges, 40)).toBeNull();
  });

  it("jumps from removed material to the end of the range before", () => {
    expect(findReverseJump(ranges, 25)).toBe(20);
    expect(findReverseJump(ranges, 30)).toBe(20);
    expect(findReverseJump(ranges, 45)).toBe(40);
  });

  it("reports the start when no range is left behind", () => {
    expect(findReverseJump(ranges, 10)).toBe("start");
    expect(findReverseJump(ranges, 4)).toBe("start");
  });
});
