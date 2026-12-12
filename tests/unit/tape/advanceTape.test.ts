import { describe, expect, it } from "vitest";

import advanceTape from "@/lib/tape/advanceTape";
import initialTapeState from "@/lib/tape/initialTapeState";

const playing = {
  ...initialTapeState,
  isPlaying: true,
  position: 10_000,
  rate: -1,
  targetRate: -1,
  totalSamples: 48_000,
};

describe("advanceTape", () => {
  it("moves backward one sample per output sample at rate -1", () => {
    const { state, isDone } = advanceTape(playing, 128, 48_000);
    expect(state.position).toBe(10_000 - 128);
    expect(isDone).toBe(false);
  });

  it("scales the step for a 44.1 kHz device", () => {
    const { state } = advanceTape({ ...playing, rate: 1 }, 441, 44_100);
    expect(state.position).toBeCloseTo(10_480, 9);
  });

  it("fades in over 5 ms and out before stopping", () => {
    const faded = advanceTape(playing, 120, 48_000);
    expect(faded.state.gain).toBeCloseTo(0.5);
    const stopping = { ...playing, gain: 0.5, isStopping: true };
    const done = advanceTape(stopping, 128, 48_000);
    expect(done.isDone).toBe(true);
    expect(done.state.isPlaying).toBe(false);
  });

  it("stops at the start of the file", () => {
    const nearStart = { ...playing, position: 50 };
    const { state, isDone } = advanceTape(nearStart, 128, 48_000);
    expect(isDone).toBe(true);
    expect(state.position).toBe(0);
  });

  it("holds a scrub at either end of the file, still playing", () => {
    const chase = {
      from: 0,
      to: 0,
      length: 0.004,
      age: 1,
    };
    const atStart = { ...playing, position: 50, chase };
    const start = advanceTape(atStart, 128, 48_000);
    expect(start.isDone).toBe(false);
    expect(start.state.position).toBe(0);
    expect(start.state.isPlaying).toBe(true);
    const atEnd = {
      ...atStart,
      position: 47_950,
      rate: 1,
      targetRate: 1,
    };
    const end = advanceTape(atEnd, 128, 48_000);
    expect(end.isDone).toBe(false);
    expect(end.state.position).toBe(48_000);
  });

  it("picks up at a queued jump once faded out, silent", () => {
    const jumping = {
      ...playing,
      gain: 0.1,
      isStopping: true,
      jump: { position: 20_000, rate: 1 },
    };
    const { state, isDone } = advanceTape(jumping, 128, 48_000);
    expect(isDone).toBe(false);
    expect(state).toMatchObject({
      isPlaying: true,
      isStopping: false,
      position: 20_000,
      rate: 1,
      gain: 0,
      jump: null,
    });
  });

  it("fades out to end with a frame step's frame, never past it", () => {
    const step = {
      ...playing,
      rate: 1,
      targetRate: 1,
      end: 11_920,
    };
    let result = advanceTape(step, 128, 48_000);
    while (!result.isDone) result = advanceTape(result.state, 128, 48_000);
    expect(result.state.gain).toBe(0);
    expect(result.state.position).toBeLessThanOrEqual(11_920);
    expect(result.state.position).toBeGreaterThan(11_920 - 256);
  });

  it("takes on a queued step's end", () => {
    const jump = { position: 20_000, rate: 1, end: 21_920 };
    const jumping = {
      ...playing,
      gain: 0,
      isStopping: true,
      jump,
    };
    const { state } = advanceTape({ ...jumping, end: 11_920 }, 128, 48_000);
    expect(state.end).toBe(21_920);
  });
});
