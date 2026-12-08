import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import findExportBlock from "@/lib/timeline/findExportBlock";

const withRegion = (end = 100): TimelineDocument => {
  const region = { id: "a", start: 0, end };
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

  it("blocks when the removed silence covers the whole file", () => {
    expect(findExportBlock(withRegion())).toBe("nothing-left");
  });

  it("allows a removed silence that leaves something", () => {
    expect(findExportBlock(withRegion(10))).toBeNull();
  });

  it("allows a removed silence that leaves one frame", () => {
    expect(findExportBlock(withRegion(99))).toBeNull();
  });

  it("allows any export once cut", () => {
    const cut = { ...withRegion(10), cuts: [{ start: 0, end: 50 }] };
    expect(findExportBlock(cut)).toBeNull();
  });
});
