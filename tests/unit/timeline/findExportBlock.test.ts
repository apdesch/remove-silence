import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import findExportBlock from "@/lib/timeline/findExportBlock";

type State = "remove" | "keep";

const withRegion = (state: State, end = 100): TimelineDocument => {
  const region = {
    id: "a",
    start: 0,
    end,
    state,
  };
  return {
totalFrames: 100,
regions: [region],
cuts: null,
splits: [],
};
};

describe("findExportBlock", () => {
  it("blocks when no silence was found", () => {
    const document = {
      totalFrames: 100,
      regions: [],
      cuts: null,
      splits: [],
    };
    expect(findExportBlock(document)).toBe("nothing-removed");
  });

  it("blocks when every silence is kept", () => {
    expect(findExportBlock(withRegion("keep", 10))).toBe("nothing-removed");
  });

  it("blocks when the removed silence covers the whole file", () => {
    expect(findExportBlock(withRegion("remove"))).toBe("nothing-left");
  });

  it("allows a removed silence that leaves something", () => {
    expect(findExportBlock(withRegion("remove", 10))).toBeNull();
  });

  it("allows a removed silence that leaves one frame", () => {
    expect(findExportBlock(withRegion("remove", 99))).toBeNull();
  });

  it("allows any export once cut", () => {
    const cut = { ...withRegion("keep", 10), cuts: [{ start: 0, end: 50 }] };
    expect(findExportBlock(cut)).toBeNull();
  });
});
