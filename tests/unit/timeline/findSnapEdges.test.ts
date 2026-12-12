import { describe, expect, it } from "vitest";

import findSnapEdges from "@/lib/timeline/findSnapEdges";

describe("findSnapEdges", () => {
  it("snaps to both ends of every silence", () => {
    const regions = [
      { id: "region-100", start: 100, end: 200 },
      { id: "region-400", start: 400, end: 450 },
    ];
    expect(findSnapEdges(regions)).toEqual([100, 200, 400, 450]);
  });

  it("has nothing to snap to with no silence", () => {
    expect(findSnapEdges([])).toEqual([]);
  });
});
