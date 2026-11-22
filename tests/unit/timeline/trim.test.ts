import { describe, expect, it } from "vitest";
import { createTimelineDocument, timelineReducer } from "@/lib/timeline/reducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
    { start: 600, end: 700 },
  ],
});

const trim = (id: string, edge: "start" | "end", frame: number) =>
  timelineReducer(detected, { type: "trimRegion", id, edge, frame });

const ranges = (document: typeof detected) => document.regions.map(({ id, start, end }) => ({ id, start, end }));

describe("trimRegion", () => {
  it("moves either edge", () => {
    expect(trim("region-100", "start", 120).regions[0]).toMatchObject({ start: 120, end: 200 });
    expect(trim("region-100", "end", 180).regions[0]).toMatchObject({ start: 100, end: 180 });
  });

  it("rounds to whole frames", () => {
    expect(trim("region-100", "start", 120.6).regions[0]?.start).toBe(121);
  });

  it("keeps at least one frame and stays inside the file", () => {
    expect(trim("region-100", "start", 500).regions[0]).toMatchObject({ start: 199, end: 200 });
    expect(trim("region-100", "end", 50).regions[0]).toMatchObject({ start: 100, end: 101 });
    expect(trim("region-100", "start", -40).regions[0]?.start).toBe(0);
    expect(trim("region-600", "end", 5000).regions[2]?.end).toBe(1000);
  });

  it("merges into neighbours it overlaps or touches, keeping its id and state", () => {
    expect(ranges(trim("region-100", "end", 420))).toEqual([
      { id: "region-100", start: 100, end: 450 },
      { id: "region-600", start: 600, end: 700 },
    ]);
    expect(ranges(trim("region-600", "start", 450))).toEqual([
      { id: "region-100", start: 100, end: 200 },
      { id: "region-600", start: 400, end: 700 },
    ]);
  });

  it("swallows several neighbours in one drag", () => {
    expect(ranges(trim("region-100", "end", 650))).toEqual([{ id: "region-100", start: 100, end: 700 }]);
  });

  it("returns the same document when nothing changes", () => {
    expect(trim("region-100", "start", 100)).toBe(detected);
    expect(trim("missing", "start", 10)).toBe(detected);
    expect(trim("region-100", "start", Number.NaN)).toBe(detected);
  });
});
