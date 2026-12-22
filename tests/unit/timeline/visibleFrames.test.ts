import { describe, expect, it } from "vitest";

import visibleFrames from "@/lib/timeline/visibleFrames";

describe("visibleFrames", () => {
  it("is the view, cut to the file", () => {
    const inside = { firstFrame: 100.5, lastFrame: 200.5 };
    expect(visibleFrames(1000, inside)).toEqual({ start: 100.5, end: 200.5 });
    const wider = { firstFrame: -50, lastFrame: 1050 };
    expect(visibleFrames(1000, wider)).toEqual({ start: 0, end: 1000 });
  });

  it("is null when the file is out of view", () => {
    const past = { firstFrame: 1000, lastFrame: 1200 };
    expect(visibleFrames(1000, past)).toBeNull();
  });
});
