import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import buildSequence from "@/lib/timeline/buildSequence";
import findSnapEdges from "@/lib/timeline/findSnapEdges";

const region = (start: number, end: number, isKept = false): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: isKept ? "keep" : "remove",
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
