import { describe, expect, it } from "vitest";

import findSounds from "@/lib/timeline/findSounds";
import listTrackItems from "@/lib/timeline/listTrackItems";

const regions = [
  { id: "region-100", start: 100, end: 200 },
  { id: "region-400", start: 400, end: 450 },
];

describe("listTrackItems", () => {
  it("lists sounds and silences together in time order", () => {
    const items = listTrackItems(regions, findSounds(regions, 1000));
    expect(items.map((item) => item.key)).toEqual([
      "sound-0",
      "region-100",
      "sound-200",
      "region-400",
      "sound-450",
    ]);
  });

  it("selects a sound by its range and a silence by its id", () => {
    const items = listTrackItems(regions, findSounds(regions, 1000));
    expect(items[0]?.selection).toEqual({ kind: "sound", start: 0, end: 100 });
    expect(items[1]?.selection).toEqual({ kind: "silence", id: "region-100" });
  });
});
