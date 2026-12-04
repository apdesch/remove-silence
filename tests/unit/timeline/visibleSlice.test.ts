import { describe, expect, it } from "vitest";

import visibleSlice from "@/lib/timeline/visibleSlice";

const clip = { sourceStart: 350, sourceEnd: 600, sequenceStart: 200 };

describe("visibleSlice", () => {
  it("returns the visible part and the file frame it starts at", () => {
    const view = { firstFrame: 300, lastFrame: 1000 };
    expect(visibleSlice(clip, view)).toEqual({
      firstFrame: 300,
      lastFrame: 450,
      sourceStart: 450,
    });
  });

  it("is null when the clip is out of view", () => {
    expect(visibleSlice(clip, { firstFrame: 450, lastFrame: 900 })).toBeNull();
  });
});
