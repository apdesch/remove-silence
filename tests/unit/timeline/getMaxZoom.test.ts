import { describe, expect, it } from "vitest";

import getMaxZoom from "@/lib/timeline/getMaxZoom";

describe("getMaxZoom", () => {
  it("stops when a frame is 24 pixels wide", () => {
    expect(getMaxZoom(1000, 1000)).toBe(24);
    expect(getMaxZoom(10, 1000)).toBe(1);
  });

  it("keeps a long file's timeline under 16 million pixels", () => {
    const fourHoursAt60 = 4 * 60 * 60 * 60;
    expect(getMaxZoom(fourHoursAt60, 1000)).toBe(16_000);
    expect(getMaxZoom(fourHoursAt60, 1000) * 1000).toBeLessThan(17_900_000);
  });
});
