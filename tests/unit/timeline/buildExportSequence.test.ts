import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import buildExportSequence from "@/lib/timeline/buildExportSequence";

// A 1000-frame file with one silence, 200–350.
const document: TimelineDocument = {
  totalFrames: 1000,
  regions: [
    {
      id: "a",
      start: 200,
      end: 350,
    },
  ],
  added: [],
};

const sources = (document: TimelineDocument) => {
  return buildExportSequence(document).clips.map((clip) => {
    return [clip.sourceStart, clip.sourceEnd, clip.sequenceStart];
  });
};

describe("buildExportSequence", () => {
  it("cuts the silences out, back to back", () => {
    expect(sources(document)).toEqual([[0, 200, 0], [350, 1000, 200]]);
    expect(buildExportSequence(document).totalFrames).toBe(850);
  });

  it("is the whole file when everything is silent", () => {
    const allSilent = [{ id: "a", start: 0, end: 1000 }];
    const sequence = buildExportSequence({ ...document, regions: allSilent });
    expect(sequence.totalFrames).toBe(1000);
  });

  it("is the whole file when there's no silence to remove", () => {
    const sequence = buildExportSequence({ ...document, regions: [] });
    expect(sequence.clips).toEqual([
      { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 },
    ]);
  });
});
