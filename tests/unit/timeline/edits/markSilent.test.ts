import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

const mark = (document: TimelineDocument, start: number, end: number) => {
  return timelineReducer(document, { type: "markSilent", start, end });
};

describe("markSilent", () => {
  it("joins the sound and the silences on both sides into one", () => {
    expect(mark(detected, 200, 400).regions).toEqual([
      { id: "region-100", start: 100, end: 450 },
    ]);
  });

  it("joins a sound at the file's start to the silence after it", () => {
    expect(mark(detected, 0, 100).regions[0]).toEqual({
      id: "region-0",
      start: 0,
      end: 200,
    });
  });

  it("keeps the marked sound, so a slider change keeps it", () => {
    const marked = mark(detected, 200, 400);
    expect(marked.added).toEqual([{ start: 200, end: 400 }]);
    const redetected = timelineReducer(marked, {
      type: "replaceRegions",
      ranges: [{ start: 120, end: 180 }],
    });
    expect(redetected.regions).toEqual([
      { id: "region-120", start: 120, end: 180 },
      { id: "region-200", start: 200, end: 400 },
    ]);
  });

  it("accepts only a whole sound", () => {
    expect(mark(detected, 250, 400)).toBe(detected);
  });
});
