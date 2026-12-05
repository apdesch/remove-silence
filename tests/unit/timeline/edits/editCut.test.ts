import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import timelineReducer from "@/lib/timeline/timelineReducer";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

describe("cut actions", () => {
  const document: TimelineDocument = {
    totalFrames: 1000,
    regions: [],
    cuts,
    splits: [],
  };

  it("trims a clip and is a no-op when nothing changes", () => {
    const trim: TimelineAction = {
      type: "trimCut",
      index: 0,
      edge: "end",
      frame: 260,
    };
    expect(timelineReducer(document, trim).cuts?.[0]?.end).toBe(260);
    const same: TimelineAction = { ...trim, frame: 200 };
    expect(timelineReducer(document, same)).toBe(document);
  });

  it("removes a clip, and ignores either action before a cut", () => {
    const remove: TimelineAction = { type: "removeCut", index: 1 };
    expect(timelineReducer(document, remove).cuts).toEqual([
      { start: 0, end: 200 },
      { start: 700, end: 1000 },
    ]);
    const uncut: TimelineDocument = { ...document, cuts: null };
    expect(timelineReducer(uncut, remove)).toBe(uncut);
  });
});

describe("removing clips after a cut", () => {
  it("keeps the last clip", () => {
    const document: TimelineDocument = {
      totalFrames: 1000,
      regions: [],
      cuts: [{ start: 0, end: 200 }],
      splits: [],
    };
    const remove: TimelineAction = { type: "removeCut", index: 0 };
    expect(timelineReducer(document, remove)).toBe(document);
  });
});
