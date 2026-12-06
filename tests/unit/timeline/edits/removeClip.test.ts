import { describe, expect, it } from "vitest";

import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

describe("removeClip", () => {
  it("merges the removed clip with the silences on both sides", () => {
    const next = timelineReducer(detected, {
      type: "removeClip",
      start: 200,
      end: 400,
    });
    expect(next.regions).toEqual([{
      id: detected.regions[0]?.id,
      start: 100,
      end: 450,
    }]);
  });

  it("joins only the side that touches, at the file's start", () => {
    const next = timelineReducer(detected, {
      type: "removeClip",
      start: 0,
      end: 100,
    });
    expect(next.regions.map(({ start, end }) => [start, end])).toEqual([
      [0, 200],
      [400, 450],
    ]);
  });

  it("refuses anything that isn't exactly a clip", () => {
    const overlapping: TimelineAction = {
      type: "removeClip",
      start: 150,
      end: 400,
    };
    expect(timelineReducer(detected, overlapping)).toBe(detected);
  });
});
