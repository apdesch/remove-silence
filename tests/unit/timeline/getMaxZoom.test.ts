import { describe, expect, it } from "vitest";

import getMaxZoom from "@/lib/timeline/getMaxZoom";

describe("getMaxZoom", () => {
  it("stops when a frame is 24 pixels wide", () => {
    expect(getMaxZoom(1000, 1000)).toBe(24);
    expect(getMaxZoom(10, 1000)).toBe(1);
  });
});
