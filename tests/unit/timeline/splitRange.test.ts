import { describe, expect, it } from "vitest";

import splitRange from "@/lib/timeline/splitRange";

describe("splitRange", () => {
  it("cuts a range at each split inside it, in order", () => {
    expect(splitRange({ start: 10, end: 50 }, [40, 20])).toEqual([
      { start: 10, end: 20 },
      { start: 20, end: 40 },
      { start: 40, end: 50 },
    ]);
  });

  it("ignores splits on its edges or outside it", () => {
    expect(splitRange({ start: 10, end: 50 }, [10, 50, 5, 60])).toEqual([
      { start: 10, end: 50 },
    ]);
  });
});
