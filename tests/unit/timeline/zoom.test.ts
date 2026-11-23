import { describe, expect, it } from "vitest";
import getMaxZoom from "@/lib/timeline/getMaxZoom";
import getTimelineView from "@/lib/timeline/getTimelineView";
import getZoomedScroll from "@/lib/timeline/getZoomedScroll";

describe("getZoomedScroll", () => {
  it("keeps the point under the pointer in place", () => {
    const scrollLeft = getZoomedScroll({
      scrollLeft: 0,
      viewportWidth: 1000,
      fromZoom: 1,
      toZoom: 2,
      anchorX: 500,
    });
    expect(scrollLeft).toBe(500);
  });

  it("never scrolls past either end", () => {
    const zoomOut = {
      scrollLeft: 900,
      viewportWidth: 1000,
      fromZoom: 2,
      toZoom: 1,
      anchorX: 0,
    };
    expect(getZoomedScroll(zoomOut)).toBe(0);
  });
});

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
});

describe("getMaxZoom", () => {
  it("stops when a frame is 24 pixels wide", () => {
    expect(getMaxZoom(1000, 1000)).toBe(24);
    expect(getMaxZoom(10, 1000)).toBe(1);
  });
});
