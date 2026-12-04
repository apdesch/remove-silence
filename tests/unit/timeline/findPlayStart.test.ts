import { describe, expect, it } from "vitest";

import findPlayStart from "@/lib/timeline/findPlayStart";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

describe("findPlayStart", () => {
  it("starts here inside a clip, or at the next one after a gap", () => {
    expect(findPlayStart(cuts, 150)).toBeNull();
    expect(findPlayStart(cuts, 250)).toBe(350);
  });

  it("starts again from the first clip at or past the end", () => {
    expect(findPlayStart(cuts, 1000)).toBe(0);
    expect(findPlayStart([{ start: 50, end: 90 }], 95)).toBe(50);
    expect(findPlayStart([], 10)).toBeNull();
  });
});
