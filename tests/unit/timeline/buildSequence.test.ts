import { describe, expect, it } from "vitest";

import buildSequence from "@/lib/timeline/buildSequence";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

const ripple = buildSequence(cuts, 1000, "ripple");
const gaps = buildSequence(cuts, 1000, "gaps");

describe("buildSequence", () => {
  it("is the whole file before a cut", () => {
    const uncut = buildSequence(null, 1000, "ripple");
    expect(uncut.clips).toEqual([
      { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 },
    ]);
    expect(uncut.isCut).toBe(false);
  });

  it("places clips back to back with ripple", () => {
    expect(ripple.clips.map((clip) => clip.sequenceStart)).toEqual([
      0, 200, 450,
    ]);
    expect(ripple.totalFrames).toBe(750);
  });

  it("keeps clip times with gaps", () => {
    expect(gaps.clips.map((clip) => clip.sequenceStart)).toEqual([
      0, 350, 700,
    ]);
    expect(gaps.totalFrames).toBe(1000);
  });
});
