import { describe, expect, it } from "vitest";

import mergeRanges from "@/lib/timeline/edits/mergeRanges";

describe("mergeRanges", () => {
  it("joins ranges that overlap or touch, in order", () => {
    const ranges = [
      { start: 300, end: 400 },
      { start: 0, end: 100 },
      { start: 100, end: 150 },
      { start: 350, end: 500 },
    ];
    expect(mergeRanges(ranges)).toEqual([
      { start: 0, end: 150 },
      { start: 300, end: 500 },
    ]);
  });

  it("keeps a range inside another as the outer one", () => {
    const ranges = [
      { start: 0, end: 500 },
      { start: 100, end: 200 },
    ];
    expect(mergeRanges(ranges)).toEqual([{ start: 0, end: 500 }]);
  });
});
