import { describe, expect, it } from "vitest";

import silentChannel from "@/lib/meter/silentChannel";
import stepMeter from "@/lib/meter/stepMeter";

const speaking = {
  level: -12,
  hold: -12,
  holdUntil: 3000,
  clipUntil: 0,
};

describe("stepMeter", () => {
  it("rises to a peak at once and holds it for 2 s", () => {
    const step = stepMeter(silentChannel, -12, { now: 1000, elapsed: 16 });
    expect(step).toEqual(speaking);
  });

  it("falls 20 dB in 1.7 s", () => {
    const step = stepMeter(speaking, -70, { now: 2700, elapsed: 1700 });
    expect(step.level).toBeCloseTo(-32, 10);
    expect(step.hold).toBe(-12);
  });

  it("lets the hold ride the bar once its 2 s run out", () => {
    const fallen = stepMeter(speaking, -70, { now: 3085, elapsed: 85 });
    expect(fallen.level).toBeCloseTo(-13, 10);
    expect(fallen.hold).toBe(fallen.level);
  });

  it("lights the clip light at −0.1 dBFS for 2 s", () => {
    const clipped = stepMeter(speaking, -0.1, { now: 1000, elapsed: 16 });
    expect(clipped.clipUntil).toBe(3000);
    const after = stepMeter(clipped, -0.2, { now: 1500, elapsed: 16 });
    expect(after.clipUntil).toBe(3000);
  });

  it("doesn't light it just under", () => {
    const step = stepMeter(speaking, -0.2, { now: 1000, elapsed: 16 });
    expect(step.clipUntil).toBe(0);
  });

  it("reads silence as the meter's floor, never negative infinity", () => {
    const step = stepMeter(silentChannel, Number.NEGATIVE_INFINITY, {
      now: 1000,
      elapsed: 16,
    });
    expect(step.level).toBe(-70);
    expect(step.hold).toBe(-70);
  });
});
