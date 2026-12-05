import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import pruneSplits from "@/lib/timeline/edits/pruneSplits";

const document: TimelineDocument = {
  totalFrames: 1000,
  regions: [{
id: "a",
start: 100,
end: 200,
state: "remove",
}],
  cuts: null,
  splits: [50, 100, 150, 200, 300],
};

describe("pruneSplits", () => {
  it("drops splits inside a region or on its edges", () => {
    expect(pruneSplits(document).splits).toEqual([50, 300]);
  });

  it("returns the same document when every split still splits a clip", () => {
    const clean = { ...document, splits: [50, 300] };
    expect(pruneSplits(clean)).toBe(clean);
  });
});
