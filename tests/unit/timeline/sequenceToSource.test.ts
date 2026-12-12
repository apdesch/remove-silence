import { describe, expect, it } from "vitest";

import buildSequence from "@/lib/timeline/buildSequence";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import sourceToSequence from "@/lib/timeline/sourceToSequence";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

const ripple = buildSequence(cuts, 1000);

describe("sequence and file frames", () => {
  it("map exactly at every clip boundary", () => {
    expect(sequenceToSource(ripple, 199)).toBe(199);
    expect(sequenceToSource(ripple, 200)).toBe(350);
    expect(sequenceToSource(ripple, 449)).toBe(599);
    expect(sequenceToSource(ripple, 450)).toBe(700);
    expect(sequenceToSource(ripple, 750)).toBe(1000);
    expect(sourceToSequence(ripple, 350)).toBe(200);
    expect(sourceToSequence(ripple, 999)).toBe(749);
  });

  it("maps removed material to where playback resumes", () => {
    expect(sourceToSequence(ripple, 250)).toBe(200);
  });
});

