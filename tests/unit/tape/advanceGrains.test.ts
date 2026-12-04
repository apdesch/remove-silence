import { describe, expect, it } from "vitest";

import advanceGrains from "@/lib/tape/advanceGrains";

const grains = { current: 1000, previous: 0, age: 0 };

describe("advanceGrains", () => {
  it("ages the current grain within a hop", () => {
    const motion = { start: 5000, step: -2 };
    expect(advanceGrains(grains, 128, motion)).toEqual({
      current: 1000,
      previous: 0,
      age: 128,
    });
  });

  it("starts a new grain where the tape reached at the hop", () => {
    const aged = { ...grains, age: 1000 };
    // The hop (1,024) falls 24 samples into the block; at −2× the tape
    // has moved 48 samples back from 5,000 by then.
    const motion = { start: 5000, step: -2 };
    expect(advanceGrains(aged, 128, motion)).toEqual({
      current: 4952,
      previous: 1000,
      age: 104,
    });
  });
});
