import { describe, expect, it } from "vitest";

import settleMeter from "@/lib/meter/settleMeter";
import silentChannel from "@/lib/meter/silentChannel";

const loud = {
  level: 0,
  hold: 0,
  holdUntil: 5000,
  clipUntil: 3000,
};

const at = (elapsed: number) => ({ now: 1000 + elapsed, elapsed });

describe("settleMeter", () => {
  it("falls halfway to the floor in 0.75 s", () => {
    expect(settleMeter(loud, at(750)).level).toBeCloseTo(-35, 10);
  });

  it("reaches the floor from full scale in 1.5 s, and stays there", () => {
    expect(settleMeter(loud, at(1500)).level).toBe(silentChannel.level);
    expect(settleMeter(loud, at(5000)).level).toBe(silentChannel.level);
  });

  it("clears the peak hold at once, onto the bar", () => {
    const settled = settleMeter(loud, at(100));
    expect(settled.hold).toBe(settled.level);
    expect(settled.holdUntil).toBe(0);
  });

  it("leaves the clip light's time alone", () => {
    expect(settleMeter(loud, at(100)).clipUntil).toBe(3000);
  });

  it("doesn't move when no time has passed", () => {
    expect(settleMeter(loud, at(0)).level).toBe(0);
  });
});
