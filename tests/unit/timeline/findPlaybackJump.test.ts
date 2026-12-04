import { describe, expect, it } from "vitest";

import findPlaybackJump from "@/lib/timeline/findPlaybackJump";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];

describe("findPlaybackJump", () => {
  it("plays inside a range, jumps between them and ends after", () => {
    expect(findPlaybackJump(cuts, 150)).toBeNull();
    expect(findPlaybackJump(cuts, 200)).toBe(350);
    expect(findPlaybackJump(cuts, 999)).toBeNull();
    expect(findPlaybackJump(cuts, 1000)).toBe("end");
  });
});
