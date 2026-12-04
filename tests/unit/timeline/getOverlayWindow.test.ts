import { describe, expect, it } from "vitest";

import getOverlayWindow from "@/lib/timeline/getOverlayWindow";

describe("getOverlayWindow", () => {
  it("adds one view's width on each side", () => {
    const window = getOverlayWindow({ firstFrame: 300, lastFrame: 400 });
    expect(window).toEqual({ start: 200, end: 500 });
  });
});
