import { describe, expect, it } from "vitest";

import tidyKeptRanges from "@/lib/export/tidyKeptRanges";

describe("tidyKeptRanges", () => {
  it("sorts the ranges and merges touching ones", () => {
    const ranges = [
      { start: 40, end: 50 },
      { start: 0, end: 10 },
      { start: 10, end: 20 },
    ];
    expect(tidyKeptRanges(ranges)).toEqual([
      { start: 0, end: 20 },
      { start: 40, end: 50 },
    ]);
  });

  it("merges overlaps and drops empty ranges", () => {
    const ranges = [
      { start: 0, end: 30 },
      { start: 5, end: 12 },
      { start: 60, end: 60 },
    ];
    expect(tidyKeptRanges(ranges)).toEqual([{ start: 0, end: 30 }]);
  });
});
