import { describe, expect, it } from "vitest";

import getTimelineView from "@/lib/timeline/getTimelineView";

describe("getTimelineView", () => {
  it("shows the whole file at zoom 1", () => {
    const scroll = { scrollLeft: 0, viewportWidth: 800 };
    expect(getTimelineView(scroll, 1, 1090)).toEqual({
      firstFrame: 0,
      lastFrame: 1090,
    });
  });

  it("shows the scrolled half when zoomed to 2", () => {
    const scroll = { scrollLeft: 800, viewportWidth: 800 };
    const view = getTimelineView(scroll, 2, 1000);
    expect(view.firstFrame).toBe(500);
    expect(view.lastFrame).toBe(1000);
  });

  it("clamps a scroll left past the end by Zoom to fit", () => {
    const scroll = { scrollLeft: 51_200, viewportWidth: 800 };
    expect(getTimelineView(scroll, 1, 1090)).toEqual({
      firstFrame: 0,
      lastFrame: 1090,
    });
    expect(getTimelineView(scroll, 2, 1000)).toEqual({
      firstFrame: 500,
      lastFrame: 1000,
    });
  });
});
