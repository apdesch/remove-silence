import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import findClips from "@/lib/timeline/findClips";
import timelineReducer from "@/lib/timeline/timelineReducer";

// A 1000-frame file with silences at 100–200 and 400–450.
const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

const split = (document: TimelineDocument, frame: number) => {
  return timelineReducer(document, { type: "split", frame });
};

const clipsOf = (document: TimelineDocument) => {
  const { regions, totalFrames, splits } = document;
  return findClips(regions, totalFrames, splits).map(({ start, end }) => {
    return [start, end];
  });
};

describe("splitAtFrame before a cut", () => {
  it("splits the clip under the frame into two touching clips", () => {
    const next = split(detected, 300);
    expect(next.splits).toEqual([300]);
    expect(clipsOf(next)).toEqual([
      [0, 100],
      [200, 300],
      [300, 400],
      [450, 1000],
    ]);
  });

  it("joins the pieces again when the frame is already a split", () => {
    expect(split(split(detected, 300), 300).splits).toEqual([]);
  });

  it("keeps splits in frame order", () => {
    const next = split(split(detected, 700), 500);
    expect(next.splits).toEqual([500, 700]);
  });

  it("does nothing in a silence, on its edges or at the file's ends", () => {
    const frames = [150, 100, 200, 0, 1000];
    const results = frames.map((frame) => split(detected, frame));
    expect(results.every((result) => result === detected)).toBe(true);
  });

  it("rounds a fractional frame to the nearest whole frame", () => {
    expect(split(detected, 299.6).splits).toEqual([300]);
  });

  it("drops a split once deleting a piece puts it on a region's edge", () => {
    const next = timelineReducer(split(detected, 300), {
      type: "removeClip",
      start: 300,
      end: 400,
    });
    expect(next.splits).toEqual([]);
    expect(next.regions.map(({ start, end }) => [start, end])).toEqual([
      [100, 200],
      [300, 450],
    ]);
  });

  it("drops a split that re-detection covers, keeping the others", () => {
    const next = timelineReducer(split(split(detected, 300), 700), {
      type: "replaceRegions",
      ranges: [{ start: 650, end: 750 }],
    });
    expect(next.splits).toEqual([300]);
  });

  it("carries splits into the cut as boundaries between kept ranges", () => {
    const withSplit = timelineReducer(split(detected, 300), {
      type: "rippleDelete",
    });
    expect(withSplit.cuts).toEqual([
      { start: 0, end: 100 },
      { start: 200, end: 300 },
      { start: 300, end: 400 },
      { start: 450, end: 1000 },
    ]);
    expect(withSplit.splits).toEqual([]);
  });
});

describe("splitAtFrame after a cut", () => {
  const cut = timelineReducer(detected, { type: "rippleDelete" });

  it("splits the kept range under the frame", () => {
    expect(split(cut, 300).cuts).toEqual([
      { start: 0, end: 100 },
      { start: 200, end: 300 },
      { start: 300, end: 400 },
      { start: 450, end: 1000 },
    ]);
  });

  it("joins two ranges that touch in the file", () => {
    expect(split(split(cut, 300), 300)).toEqual(cut);
  });

  it("never joins ranges a removed silence separates", () => {
    expect(split(cut, 200)).toBe(cut);
    expect(split(cut, 450)).toBe(cut);
  });
});
