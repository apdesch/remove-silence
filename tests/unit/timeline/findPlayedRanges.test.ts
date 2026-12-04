import { describe, expect, it } from "vitest";

import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";

import findPlayedRanges from "@/lib/timeline/findPlayedRanges";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

describe("findPlayedRanges", () => {
  const region = (start: number, end: number, isKept = false): Region => ({
    id: `region-${start}`,
    start,
    end,
    state: isKept ? "keep" : "remove",
  });
  const ripple: SequenceMode = "ripple";
  const base = {
    cuts: null,
    sequenceMode: ripple,
    isSkipping: false,
    regions: [region(200, 350), region(600, 700, true)],
    totalFrames: 1000,
  };

  it("plays everything unless skipping or cut", () => {
    expect(findPlayedRanges(base)).toBeNull();
  });

  it("skips only silences marked for removal", () => {
    expect(findPlayedRanges({ ...base, isSkipping: true })).toEqual({
      ranges: [
        { start: 0, end: 200 },
        { start: 350, end: 1000 },
      ],
      mode: "jump",
    });
  });

  it("plays everything when skipping would leave nothing", () => {
    const allSilent = { ...base, isSkipping: true, regions: [region(0, 1000)] };
    expect(findPlayedRanges(allSilent)).toBeNull();
  });

  it("plays the clips after a cut, muting gaps", () => {
    const gaps: SequenceMode = "gaps";
    const cut = { ...base, cuts, sequenceMode: gaps };
    expect(findPlayedRanges(cut)).toEqual({ ranges: cuts, mode: "mute" });
  });
});
