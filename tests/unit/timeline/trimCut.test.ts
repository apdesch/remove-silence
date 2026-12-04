import { describe, expect, it } from "vitest";

import type { RegionEdge } from "@/lib/timeline/trimRegion";

import trimCut from "@/lib/timeline/trimCut";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

const trimAt = (index: number, edge: RegionEdge, frame: number) => {
  return trimCut(cuts, { index, edge, frame }, 1000);
};

describe("trimCut", () => {
  it("extends into the removed silence but not into the next clip", () => {
    expect(trimAt(0, "end", 260)[0]).toEqual({
      start: 0,
      end: 260,
    });
    expect(trimAt(0, "end", 500)[0]).toEqual({
      start: 0,
      end: 350,
    });
  });

  it("keeps at least one frame and stays inside the file", () => {
    expect(trimAt(1, "start", 650)[1]).toEqual({
      start: 599,
      end: 600,
    });
    expect(trimAt(2, "end", 1200)).toBe(cuts);
  });
});
