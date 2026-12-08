import { describe, expect, it } from "vitest";

import freshGrains from "@/lib/tape/freshGrains";

describe("freshGrains", () => {
  it("starts both grains at the place, facing the rate's way", () => {
    expect(freshGrains(4800, -2)).toEqual({
      current: 4800,
      previous: 4800,
      age: 0,
      direction: -1,
      previousDirection: -1,
    });
  });

  it("faces forward when the tape starts still", () => {
    expect(freshGrains(0, 0).direction).toBe(1);
  });
});
