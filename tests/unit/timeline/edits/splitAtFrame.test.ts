import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [{ start: 100, end: 200 }],
});

const split = (document: TimelineDocument, frame: number) => {
  return timelineReducer(document, { type: "split", frame });
};

describe("splitAtFrame", () => {
  it("splits the silence under the frame into two that touch", () => {
    expect(split(detected, 150).regions).toEqual([
      { id: "region-100", start: 100, end: 150 },
      { id: "region-150", start: 150, end: 200 },
    ]);
  });

  it("joins the two halves again at the split", () => {
    expect(split(split(detected, 150), 150).regions).toEqual([
      { id: "region-100", start: 100, end: 200 },
    ]);
  });

  it("splits at the start of a frame between frames", () => {
    expect(split(detected, 149.6).regions[1]?.start).toBe(150);
  });

  it("does nothing at a silence's edge or over sound", () => {
    expect(split(detected, 100)).toBe(detected);
    expect(split(detected, 200)).toBe(detected);
    expect(split(detected, 500)).toBe(detected);
  });
});
