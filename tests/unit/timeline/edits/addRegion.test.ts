import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [{ start: 100, end: 200 }],
});

const add = (document: TimelineDocument, frame: number) => {
  return timelineReducer(document, { type: "addRegion", frame, frames: 15 });
};

describe("addRegion", () => {
  it("adds half a second from the frame", () => {
    const added = add(detected, 500);
    expect(added.regions[1]).toEqual({
      id: "region-500",
      start: 500,
      end: 515,
    });
    expect(added.added).toEqual([{ start: 500, end: 515 }]);
  });

  it("joins a silence it reaches", () => {
    expect(add(detected, 90).regions).toEqual([
      { id: "region-90", start: 90, end: 200 },
    ]);
  });

  it("extends a silence from its end", () => {
    expect(add(detected, 200).regions).toEqual([
      { id: "region-100", start: 100, end: 215 },
    ]);
  });

  it("stops at the file's end", () => {
    expect(add(detected, 990).regions[1]?.end).toBe(1000);
  });

  it("does nothing inside a silence, its first frame included", () => {
    expect(add(detected, 100)).toBe(detected);
    expect(add(detected, 150)).toBe(detected);
  });

  it("survives a slider change", () => {
    const redetected = timelineReducer(add(detected, 500), {
      type: "replaceRegions",
      ranges: [{ start: 600, end: 700 }],
    });
    expect(redetected.regions).toEqual([
      { id: "region-500", start: 500, end: 515 },
      { id: "region-600", start: 600, end: 700 },
    ]);
  });
});
