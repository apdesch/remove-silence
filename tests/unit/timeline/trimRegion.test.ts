import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    {
      start: 100,
      end: 200,
    },
    {
      start: 400,
      end: 450,
    },
    {
      start: 600,
      end: 700,
    },
  ],
});

const trim = (id: string, edge: "start" | "end", frame: number) => {
  return timelineReducer(detected, {
    type: "trimRegion",
    id,
    edge,
    frame,
  });
};

const firstRegion = (edge: "start" | "end", frame: number) => {
  return trim("region-100", edge, frame).regions[0];
};

const ranges = (document: TimelineDocument) => {
  return document.regions.map(({ id, start, end }) => ({ id, start, end }));
};

describe("trimRegion", () => {
  it("moves either edge", () => {
    expect(firstRegion("start", 120)).toMatchObject({ start: 120, end: 200 });
    expect(firstRegion("end", 180)).toMatchObject({ start: 100, end: 180 });
  });

  it("rounds to whole frames", () => {
    expect(firstRegion("start", 120.6)?.start).toBe(121);
  });

  it("keeps at least one frame and stays inside the file", () => {
    expect(firstRegion("start", 500)).toMatchObject({ start: 199, end: 200 });
    expect(firstRegion("end", 50)).toMatchObject({ start: 100, end: 101 });
    expect(firstRegion("start", -40)?.start).toBe(0);
    expect(trim("region-600", "end", 5000).regions[2]?.end).toBe(1000);
  });

  it("stops at a neighbor's edge and never changes it", () => {
    expect(ranges(trim("region-100", "end", 420))).toEqual([
      { id: "region-100", start: 100, end: 400 },
      { id: "region-400", start: 400, end: 450 },
      { id: "region-600", start: 600, end: 700 },
    ]);
    expect(ranges(trim("region-600", "start", 300))).toEqual([
      { id: "region-100", start: 100, end: 200 },
      { id: "region-400", start: 400, end: 450 },
      { id: "region-600", start: 450, end: 700 },
    ]);
  });

  it("can't jump over a neighbor in one drag", () => {
    expect(firstRegion("end", 650)).toEqual({
      id: "region-100",
      start: 100,
      end: 400,
      state: "remove",
    });
  });

  it("returns the same document when nothing changes", () => {
    expect(trim("region-100", "start", 100)).toBe(detected);
    expect(trim("missing", "start", 10)).toBe(detected);
    expect(trim("region-100", "start", Number.NaN)).toBe(detected);
  });
});
