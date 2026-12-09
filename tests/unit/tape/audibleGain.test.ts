import { describe, expect, it } from "vitest";

import audibleGain from "@/lib/tape/audibleGain";
import initialTapeState from "@/lib/tape/initialTapeState";

const glide = {
  from: 0,
  to: 0,
  length: 0.01,
  age: 1,
};

const tape = { ...initialTapeState, isPlaying: true, gain: 0.8 };

describe("audibleGain", () => {
  it("is the fade's gain when not scrubbing", () => {
    expect(audibleGain({ ...tape, scrubLevel: 0 })).toBe(0.8);
  });

  it("scales by the scrub's level while scrubbing", () => {
    expect(audibleGain({ ...tape, chase: glide, scrubLevel: 0.5 })).toBe(0.4);
    expect(audibleGain({ ...tape, chase: glide, scrubLevel: 0 })).toBe(0);
  });
});
