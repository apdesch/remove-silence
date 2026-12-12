import { describe, expect, it } from "vitest";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import findSounds from "@/lib/timeline/findSounds";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

describe("findSounds", () => {
  it("returns the audio between, before and after the regions", () => {
    expect(findSounds(detected.regions, 1000)).toEqual([
      { start: 0, end: 100 },
      { start: 200, end: 400 },
      { start: 450, end: 1000 },
    ]);
  });

  it("leaves out empty gaps where regions touch", () => {
    const touching = timelineReducer(createTimelineDocument(300), {
      type: "replaceRegions",
      ranges: [
        { start: 0, end: 100 },
        { start: 100, end: 300 },
      ],
    });
    expect(findSounds(touching.regions, 300)).toEqual([]);
  });
});
