import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import buildExportSequence from "@/lib/timeline/buildExportSequence";

// A 1000-frame file with one silence, 200–350.
const uncut: TimelineDocument = {
  totalFrames: 1000,
  regions: [
    {
      id: "a",
      start: 200,
      end: 350,
    },
  ],
  cuts: null,
  splits: [],
};

const sources = (document: TimelineDocument, mode: "ripple" | "gaps") => {
  return buildExportSequence(document, mode).clips.map((clip) => {
    return [clip.sourceStart, clip.sourceEnd, clip.sequenceStart];
  });
};

describe("buildExportSequence", () => {
  it("cuts the removed silences out when nothing was cut", () => {
    expect(sources(uncut, "ripple")).toEqual([[0, 200, 0], [350, 1000, 200]]);
    expect(buildExportSequence(uncut, "ripple").totalFrames).toBe(850);
  });

  it("leaves gaps at their place when Leave gaps is on", () => {
    expect(sources(uncut, "gaps")).toEqual([[0, 200, 0], [350, 1000, 350]]);
    expect(buildExportSequence(uncut, "gaps").totalFrames).toBe(1000);
  });

  it("exports a real cut as it is, trims included", () => {
    const cut = { ...uncut, cuts: [{ start: 0, end: 260 }] };
    expect(sources(cut, "ripple")).toEqual([[0, 260, 0]]);
  });

  it("is the whole file when there's no silence to remove", () => {
    const document = { ...uncut, regions: [] };
    const sequence = buildExportSequence(document, "ripple");
    expect(sequence.clips).toEqual([
      { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 },
    ]);
  });
});
