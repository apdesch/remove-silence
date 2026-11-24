import { describe, expect, it } from "vitest";
import isInRanges from "@/lib/timeline/isInRanges";
import visibleSlice from "@/lib/timeline/visibleSlice";

const clip = { sourceStart: 350, sourceEnd: 600, sequenceStart: 200 };

describe("visibleSlice", () => {
  it("returns the visible part and the file frame it starts at", () => {
    const view = { firstFrame: 300, lastFrame: 1000 };
    expect(visibleSlice(clip, view)).toEqual({
      firstFrame: 300,
      lastFrame: 450,
      sourceStart: 450,
    });
  });

  it("is null when the clip is out of view", () => {
    expect(visibleSlice(clip, { firstFrame: 450, lastFrame: 900 })).toBeNull();
  });
});

describe("isInRanges", () => {
  it("includes the start and excludes the end", () => {
    const ranges = [{ start: 10, end: 20 }];
    expect(isInRanges(ranges, 10)).toBe(true);
    expect(isInRanges(ranges, 20)).toBe(false);
    expect(isInRanges(null, 10)).toBe(false);
  });
});
