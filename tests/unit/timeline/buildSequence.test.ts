import { describe, expect, it } from "vitest";

import buildSequence from "@/lib/timeline/buildSequence";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

const ripple = buildSequence(cuts, 1000);

describe("buildSequence", () => {
  it("is the whole file before a cut", () => {
    const uncut = buildSequence(null, 1000);
    expect(uncut.clips).toEqual([
      { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 },
    ]);
    expect(uncut.isCut).toBe(false);
  });

  it("places clips back to back", () => {
    expect(ripple.clips.map((clip) => clip.sequenceStart)).toEqual([
      0, 200, 450,
    ]);
    expect(ripple.totalFrames).toBe(750);
  });
});
