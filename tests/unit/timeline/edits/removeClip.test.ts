import { describe, expect, it } from "vitest";
import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer, {
  type TimelineAction,
} from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

describe("removeClip", () => {
  it("marks an exact clip for removal without touching neighbours", () => {
    const next = timelineReducer(detected, {
      type: "removeClip",
      start: 200,
      end: 400,
    });
    expect(next.regions.map(({ start, end }) => ({ start, end }))).toEqual([
      { start: 100, end: 200 },
      { start: 200, end: 400 },
      { start: 400, end: 450 },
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
