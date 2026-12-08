import { describe, expect, it } from "vitest";

import chasePointer from "@/lib/tape/chasePointer";
import initialTapeState from "@/lib/tape/initialTapeState";

const tape = {
  ...initialTapeState,
  isPlaying: true,
  gain: 1,
  position: 48_000,
  totalSamples: 480_000,
};

// A glide that has already reached its target.
const resting = (to: number) => ({
  from: to,
  to,
  length: 0.01,
  age: 1,
});

const block = 128 / 48_000;

describe("chasePointer", () => {
  it("leaves a tape that isn't scrubbing alone", () => {
    const playing = { ...tape, rate: 2, targetRate: 2 };
    expect(chasePointer(playing, block)).toBe(playing);
  });

  it("closes the gap in 15 ms: 360 samples ahead is half speed", () => {
    const chased = chasePointer({ ...tape, chase: resting(48_360) }, block);
    expect(chased.rate).toBe(0.5);
    expect(chased.targetRate).toBe(0.5);
  });

  it("goes backward toward a pointer behind it", () => {
    const chased = chasePointer({ ...tape, chase: resting(47_280) }, block);
    expect(chased.rate).toBe(-1);
  });

  it("stands still on the pointer", () => {
    const chased = chasePointer({ ...tape, chase: resting(48_000) }, block);
    expect(chased.rate).toBe(0);
  });

  it("moves at the glide's speed while it lasts", () => {
    // 288 samples (one pixel at 6 ms) over 0.1 s is 0.06×.
    const glide = {
      from: 48_000,
      to: 48_288,
      length: 0.1,
      age: 0,
    };
    const chased = chasePointer({ ...tape, chase: glide }, block);
    expect(chased.rate).toBeCloseTo(0.06);
    expect(chased.chase?.age).toBeCloseTo(block);
  });

  it("goes no faster than 16×", () => {
    const ahead = chasePointer({ ...tape, chase: resting(90_000) }, block);
    const behind = chasePointer({ ...tape, chase: resting(10_000) }, block);
    expect(ahead.rate).toBe(16);
    expect(behind.rate).toBe(-16);
  });

  it("jumps to 15 ms short of a pointer more than 1 s away", () => {
    const chased = chasePointer({ ...tape, chase: resting(240_000) }, block);
    expect(chased.isStopping).toBe(true);
    expect(chased.jump).toEqual({ position: 239_280, rate: 0 });
  });

  it("lands short on the near side going backward", () => {
    const far = { ...tape, position: 300_000, chase: resting(0) };
    expect(chasePointer(far, block).jump).toEqual({ position: 720, rate: 0 });
  });

  it("chases instead of jumping again while a fade is under way", () => {
    const fading = { ...tape, isStopping: true, chase: resting(240_000) };
    const chased = chasePointer(fading, block);
    expect(chased.jump).toBeNull();
    expect(chased.rate).toBe(16);
  });
});
