import { describe, expect, it } from "vitest";

import widenView from "@/lib/timeline/widenView";

describe("widenView", () => {
  it("adds an eighth of the view on each side", () => {
    const view = { firstFrame: 400, lastFrame: 600 };
    expect(widenView(view, 1000)).toEqual({ firstFrame: 375, lastFrame: 625 });
  });

  it("stops at the start and end of the file", () => {
    expect(widenView({ firstFrame: 10, lastFrame: 250 }, 1000)).toEqual({
      firstFrame: 0,
      lastFrame: 280,
    });
    expect(widenView({ firstFrame: 850, lastFrame: 1000 }, 1000)).toEqual({
      firstFrame: 831.25,
      lastFrame: 1000,
    });
  });

  it("covers the whole file when it all fits", () => {
    const view = { firstFrame: 0, lastFrame: 1000 };
    expect(widenView(view, 1000)).toEqual(view);
  });
});
