import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import leavesNothing from "@/lib/timeline/leavesNothing";

type State = "remove" | "keep";

const withRegion = (state: State, end = 100): TimelineDocument => {
  const region = {
    id: "a",
    start: 0,
    end,
    state,
  };
  return { totalFrames: 100, regions: [region], cuts: null };
};

describe("leavesNothing", () => {
  it("is true when one removed region covers the whole file", () => {
    expect(leavesNothing(withRegion("remove"))).toBe(true);
  });

  it("is false when that region is kept", () => {
    expect(leavesNothing(withRegion("keep"))).toBe(false);
  });

  it("is false with no regions, even for a one-frame file", () => {
    const document = { totalFrames: 1, regions: [], cuts: null };
    expect(leavesNothing(document)).toBe(false);
  });

  it("is false once cut, since a clip always remains", () => {
    const cut = { ...withRegion("remove"), cuts: [{ start: 0, end: 1 }] };
    expect(leavesNothing(cut)).toBe(false);
  });

  it("is false when one frame is left", () => {
    expect(leavesNothing(withRegion("remove", 99))).toBe(false);
  });
});
