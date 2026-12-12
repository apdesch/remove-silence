import { describe, expect, it } from "vitest";

import findEdges from "@/lib/timeline/findEdges";

const region = (start: number, end: number) => ({
  id: `region-${start}`,
  start,
  end,
});

describe("findEdges", () => {
  it("lists every sound's and silence's ends in order, once each", () => {
    const regions = [region(100, 200), region(400, 450)];
    expect(findEdges(regions, 1000)).toEqual([0, 100, 200, 400, 450, 1000]);
  });

  it("has a split between touching silences as its own edge", () => {
    const regions = [region(100, 150), region(150, 200)];
    expect(findEdges(regions, 1000)).toEqual([0, 100, 150, 200, 1000]);
  });

  it("is the file's two ends with no silence", () => {
    expect(findEdges([], 1000)).toEqual([0, 1000]);
  });
});
