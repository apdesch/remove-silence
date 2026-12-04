import { describe, expect, it } from "vitest";

import type { Region } from "@/lib/timeline/createTimelineDocument";

import describeRemoval from "@/lib/timeline/describeRemoval";

const region = (start: number, end: number, isKept = false): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: isKept ? "keep" : "remove",
});

describe("describeRemoval", () => {
  it("counts removed time and cuts from frames", () => {
    const regions = [region(200, 1400), region(5000, 5600)];
    expect(describeRemoval(regions, 10000, 100)).toBe(
      "Removes 0:18 of 1:40 (18%) · 2 cuts",
    );
  });

  it("leaves kept silences out", () => {
    const regions = [region(200, 1400, true), region(5000, 5100)];
    expect(describeRemoval(regions, 10000, 100)).toBe(
      "Removes 0:01 of 1:40 (1%) · 1 cut",
    );
  });

  it("has a default before detection and when nothing is removed", () => {
    expect(describeRemoval(null, 10000, 100)).toBe("—");
    expect(describeRemoval([], 10000, 100)).toBe("Removes nothing");
  });
});

describe("describeRemoval when nothing would be left", () => {
  it("says so instead of a percentage", () => {
    expect(describeRemoval([region(0, 10000)], 10000, 100)).toBe(
      "Removes everything: nothing would be left",
    );
  });
});
