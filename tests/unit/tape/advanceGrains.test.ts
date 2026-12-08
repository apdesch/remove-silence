import { describe, expect, it } from "vitest";

import advanceGrains from "@/lib/tape/advanceGrains";

const grains = {
  current: 1000,
  previous: 0,
  age: 0,
  direction: -1,
  previousDirection: -1,
};

describe("advanceGrains", () => {
  it("ages the current grain within a hop", () => {
    const motion = { start: 5000, step: -2, oneX: 1 };
    expect(advanceGrains(grains, 128, motion)).toEqual({ ...grains, age: 128 });
  });

  it("starts a new grain centered on where the tape will be", () => {
    const aged = { ...grains, age: 1000 };
    // The hop (1,024) falls 24 samples into the block; at −2× the tape
    // has moved 48 samples back from 5,000 by then (4,952), and the grain
    // starts 1,024 earlier, as it reads back at 1× while the tape goes 2×.
    const motion = { start: 5000, step: -2, oneX: 1 };
    expect(advanceGrains(aged, 128, motion)).toEqual({
      current: 3928,
      previous: 1000,
      age: 104,
      direction: -1,
      previousDirection: -1,
    });
  });

  it("turns new grains around while the old one keeps its way", () => {
    const aged = { ...grains, age: 1000 };
    const motion = { start: 5000, step: 0.5, oneX: 1 };
    const turned = advanceGrains(aged, 128, motion);
    expect(turned.direction).toBe(1);
    expect(turned.previousDirection).toBe(-1);
  });

  it("keeps the last direction while the tape stands still", () => {
    const aged = { ...grains, age: 1000 };
    const motion = { start: 5000, step: 0, oneX: 1 };
    expect(advanceGrains(aged, 128, motion).direction).toBe(-1);
  });
});
