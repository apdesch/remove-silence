import { describe, expect, it } from "vitest";

import nextShuttleRate from "@/lib/tape/nextShuttleRate";

describe("nextShuttleRate", () => {
  it("starts at 1× from stopped", () => {
    expect(nextShuttleRate(0, "reverse")).toBe(-1);
    expect(nextShuttleRate(0, "forward")).toBe(1);
  });

  it("steps up in quarters to 2×, then to 3× and 4×", () => {
    const presses = [-1];
    const press = () => nextShuttleRate(presses.at(-1) ?? 0, "reverse");
    for (let count = 0; count < 7; count += 1) presses.push(press());
    expect(presses).toEqual([-1, -1.25, -1.5, -1.75, -2, -3, -4, -4]);
    expect(nextShuttleRate(1.5, "forward")).toBe(1.75);
  });

  it("turns round at 1× from the other direction", () => {
    expect(nextShuttleRate(4, "reverse")).toBe(-1);
    expect(nextShuttleRate(-2, "forward")).toBe(1);
  });
});

describe("nextShuttleRate from a chosen speed", () => {
  it("starts at the chosen speed and steps up the ladder", () => {
    expect(nextShuttleRate(0, "forward", 0.5)).toBe(0.5);
    expect(nextShuttleRate(0.5, "forward", 0.5)).toBe(1);
    expect(nextShuttleRate(0, "reverse", 1.5)).toBe(-1.5);
    expect(nextShuttleRate(-1.5, "reverse", 1.5)).toBe(-1.75);
  });
});
