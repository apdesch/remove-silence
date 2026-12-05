import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import buildSequence from "@/lib/timeline/buildSequence";
import findClips from "@/lib/timeline/findClips";
import listTrackItems from "@/lib/timeline/listTrackItems";

const region = (start: number, end: number): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: "remove",
});
const regions = [region(200, 350), region(600, 700)];

describe("listTrackItems", () => {
  it("interleaves clips and silences in time order before a cut", () => {
    const uncut = buildSequence(null, 1000, "ripple");
    const clips = findClips(regions, 1000);
    const items = listTrackItems(uncut, regions, clips);
    const keys = items.map((item) => item.key);
    expect(keys).toEqual([
      "clip-0",
      "region-200",
      "clip-350",
      "region-600",
      "clip-700",
    ]);
  });

  it("lists the cut sequence's clips after a cut", () => {
    const cuts = [
      { start: 0, end: 200 },
      { start: 350, end: 600 },
    ];
    const items = listTrackItems(buildSequence(cuts, 1000, "ripple"), [], []);
    expect(items.map((item) => [item.key, item.start])).toEqual([
      ["cut-0", 0],
      ["cut-1", 200],
    ]);
  });
});
