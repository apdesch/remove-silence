import { describe, expect, it } from "vitest";

import snapFrame from "@/lib/timeline/snapFrame";

describe("snapFrame", () => {
  it("snaps within the tolerance, including at it", () => {
    expect(snapFrame(103, [100, 200], 4)).toBe(100);
    expect(snapFrame(104, [100, 200], 4)).toBe(100);
  });

  it("leaves a frame past the tolerance alone", () => {
    expect(snapFrame(105, [100, 200], 4)).toBe(105);
  });

  it("picks the nearer of two targets", () => {
    expect(snapFrame(149, [146, 151], 4)).toBe(151);
  });
});
