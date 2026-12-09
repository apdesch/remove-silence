import { describe, expect, it } from "vitest";

import easeScrubLevel from "@/lib/tape/easeScrubLevel";
import initialTapeState from "@/lib/tape/initialTapeState";

const glide = {
  from: 0,
  to: 0,
  length: 0.01,
  age: 1,
};

const tape = { ...initialTapeState, isPlaying: true, chase: glide };

describe("easeScrubLevel", () => {
  it("rises toward full at a hundredth of normal speed or more", () => {
    // One 10 ms time constant: 1 − e^−1 of the way.
    const level = easeScrubLevel({ ...tape, rate: 2 }, 0.01);
    expect(level).toBeCloseTo(1 - Math.exp(-1));
  });

  it("aims below full under a hundredth of normal speed", () => {
    const still = { ...tape, rate: 1 / 200, scrubLevel: 0.5 };
    expect(easeScrubLevel(still, 1)).toBeCloseTo(0.5);
  });

  it("falls toward silence when the hand stops", () => {
    const stopped = { ...tape, rate: 0, scrubLevel: 1 };
    expect(easeScrubLevel(stopped, 0.01)).toBeCloseTo(Math.exp(-1));
  });

  it("eases the same however the time is split into blocks", () => {
    const moving = { ...tape, rate: 1 };
    const half = easeScrubLevel(moving, 0.005);
    const twice = easeScrubLevel({ ...moving, scrubLevel: half }, 0.005);
    expect(twice).toBeCloseTo(easeScrubLevel(moving, 0.01));
  });
});
