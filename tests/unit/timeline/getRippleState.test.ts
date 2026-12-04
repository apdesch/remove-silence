import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import getRippleState from "@/lib/timeline/getRippleState";

const region = (start: number, end: number, isKept = false): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: isKept ? "keep" : "remove",
});

describe("getRippleState", () => {
  it("offers ripple when something is marked and something is left", () => {
    const state = getRippleState([region(200, 350)], 1000, false);
    expect(state).toEqual({ canRipple: true, label: "Ripple delete" });
  });

  it("refuses with nothing marked, after a cut, or with nothing left", () => {
    expect(getRippleState([region(0, 100, true)], 1000, false).canRipple)
      .toBe(false);
    expect(getRippleState([region(200, 350)], 1000, true).canRipple)
      .toBe(false);
    expect(getRippleState([region(0, 1000)], 1000, false)).toEqual({
      canRipple: false,
      label: "Ripple delete (nothing would be left)",
    });
  });
});
