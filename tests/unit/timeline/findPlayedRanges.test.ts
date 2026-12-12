import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import findPlayedRanges from "@/lib/timeline/findPlayedRanges";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
describe("findPlayedRanges", () => {
  const region = (start: number, end: number): Region => ({
    id: `region-${start}`,
    start,
    end,
  });
  const base = {
    isSkipping: false,
    regions: [region(200, 350)],
    totalFrames: 1000,
  };

  it("plays everything unless skipping or cut", () => {
    expect(findPlayedRanges(base)).toBeNull();
  });

  it("skips the silences", () => {
    expect(findPlayedRanges({ ...base, isSkipping: true })).toEqual({
      ranges: [
        { start: 0, end: 200 },
        { start: 350, end: 1000 },
      ],
    });
  });

  it("plays everything when skipping would leave nothing", () => {
    const allSilent = { ...base, isSkipping: true, regions: [region(0, 1000)] };
    expect(findPlayedRanges(allSilent)).toBeNull();
  });
});
