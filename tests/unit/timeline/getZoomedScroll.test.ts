import { describe, expect, it } from "vitest";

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
