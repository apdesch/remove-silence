import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [{ start: 100, end: 200 }],
});

const blade = (document: TimelineDocument, frame: number) => {
  return timelineReducer(document, { type: "blade", frame, frames: 12 });
};

describe("bladeAtFrame", () => {
  it("splits on a silence", () => {
    expect(blade(detected, 150).regions.map((region) => region.end)).toEqual([
      150, 200,
    ]);
  });

  it("adds a silent region over sound", () => {
    expect(blade(detected, 500).regions[1]).toEqual({
      id: "region-500",
      start: 500,
      end: 512,
    });
  });

  it("does nothing on a silence's first frame", () => {
    expect(blade(detected, 100)).toBe(detected);
  });
});
