import { describe, expect, it } from "vitest";

import isMeterAtRest from "@/lib/meter/isMeterAtRest";
import silentChannel from "@/lib/meter/silentChannel";

const now = 10_000;

const loud = {
  level: -12,
  hold: -12,
  holdUntil: now + 2000,
  clipUntil: 0,
};

describe("isMeterAtRest", () => {
  it("rests when silent bars stay silent", () => {
    const bars = [silentChannel, silentChannel];
    expect(isMeterAtRest(bars, bars, now)).toBe(true);
  });

  it("rests when paused on a loud spot, the hold on the bar", () => {
    expect(isMeterAtRest([loud, loud], [loud, loud], now)).toBe(true);
  });

  it("runs on the first frame, with nothing to compare", () => {
    expect(isMeterAtRest([], [loud, loud], now)).toBe(false);
  });

  it("runs while a bar falls", () => {
    const fallen = { ...loud, level: -12.2, hold: -12.2 };
    expect(isMeterAtRest([loud], [fallen], now)).toBe(false);
  });

  it("runs while a hold line waits above the bar", () => {
    const held = { ...loud, level: -30, hold: -12 };
    expect(isMeterAtRest([held], [held], now)).toBe(false);
  });

  it("runs until a clip light goes out", () => {
    const clipped = { ...loud, clipUntil: now + 500 };
    expect(isMeterAtRest([clipped], [clipped], now)).toBe(false);
    expect(isMeterAtRest([clipped], [clipped], now + 500)).toBe(true);
  });

  it("rests when paused on a clip, the light kept on by it", () => {
    const before = {
      ...loud,
      level: 0,
      hold: 0,
      clipUntil: now + 1984,
    };
    const after = { ...before, clipUntil: now + 2000 };
    expect(isMeterAtRest([before], [after], now)).toBe(true);
  });
});
