import { describe, expect, it } from "vitest";
import buildSequence from "@/lib/timeline/buildSequence";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import findSnapEdges from "@/lib/timeline/findSnapEdges";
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

describe("findSnapEdges", () => {
  it("uses silence edges before a cut and clip edges after", () => {
    const regions = [region(200, 350)];
    expect(findSnapEdges(buildSequence(null, 1000, "ripple"), regions))
      .toEqual([200, 350]);
    const cuts = [
      { start: 0, end: 200 },
      { start: 350, end: 1000 },
    ];
    expect(findSnapEdges(buildSequence(cuts, 1000, "ripple"), regions))
      .toEqual([0, 200, 200, 850]);
  });
});
