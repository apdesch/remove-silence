import { describe, expect, it } from "vitest";

import isMeterAtRest from "@/lib/meter/isMeterAtRest";
import settleMeter from "@/lib/meter/settleMeter";
import silentChannel from "@/lib/meter/silentChannel";

const now = 10_000;

const loud = {
  level: -12,
  hold: -12,
  holdUntil: now + 2000,
  clipUntil: 0,
};

describe("isMeterAtRest", () => {
  it("rests when both bars are on the floor", () => {
    expect(isMeterAtRest([silentChannel, silentChannel], now)).toBe(true);
  });

  it("runs while either bar is up", () => {
    expect(isMeterAtRest([silentChannel, loud], now)).toBe(false);
  });

  it("runs on when no time passed between two frames", () => {
    const same = settleMeter(loud, { now, elapsed: 0 });
    expect(same.level).toBe(loud.level);
    expect(isMeterAtRest([same], now)).toBe(false);
  });

  it("runs while a hold line waits above the bar", () => {
    const held = { ...silentChannel, hold: -12, holdUntil: now + 2000 };
    expect(isMeterAtRest([held], now)).toBe(false);
  });

  it("runs until a clip light goes out", () => {
    const clipped = { ...silentChannel, clipUntil: now + 500 };
    expect(isMeterAtRest([clipped], now)).toBe(false);
    expect(isMeterAtRest([clipped], now + 500)).toBe(true);
  });
});
