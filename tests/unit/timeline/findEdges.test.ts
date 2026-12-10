import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import buildSequence from "@/lib/timeline/buildSequence";
import findEdges from "@/lib/timeline/findEdges";

const region = (start: number, end: number): Region => ({
  id: `region-${start}`,
  start,
  end,
});

const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

describe("findEdges", () => {
  it("stops where each clip and silence starts and ends", () => {
    const regions = [region(700, 1000), region(200, 350)];
    expect(findEdges(buildSequence(null, 1000, "ripple"), regions, []))
      .toEqual([0, 200, 350, 700, 1000]);
  });

  it("stops between silences that touch", () => {
    const regions = [region(0, 200), region(200, 350)];
    expect(findEdges(buildSequence(null, 1000, "ripple"), regions, []))
      .toEqual([0, 200, 350, 1000]);
  });

  it("stops at a split in a clip", () => {
    const regions = [region(200, 350)];
    expect(findEdges(buildSequence(null, 1000, "ripple"), regions, [500]))
      .toEqual([0, 200, 350, 500, 1000]);
  });

  it("stops at both ends of a file with no silences", () => {
    expect(findEdges(buildSequence(null, 1000, "ripple"), [], []))
      .toEqual([0, 1000]);
  });

  it("stops once at each join after a ripple delete", () => {
    expect(findEdges(buildSequence(cuts, 1000, "ripple"), [], []))
      .toEqual([0, 350, 700, 1000]);
  });

  it("stops at both sides of a gap", () => {
    expect(findEdges(buildSequence(cuts, 1000, "gaps"), [], []))
      .toEqual([0, 200, 350, 600, 700, 1000]);
  });
});
