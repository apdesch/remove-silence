import { describe, expect, it } from "vitest";

import nextGlide from "@/lib/tape/nextGlide";

describe("nextGlide", () => {
  it("starts from the tape on the first move, almost at once", () => {
    expect(nextGlide(null, 48_000, 48_288)).toEqual({
      from: 48_000,
      to: 48_288,
      length: 0.004,
      age: 0,
    });
  });

  it("glides over the time since the last move, from where it was", () => {
    const halfway = {
      from: 48_000,
      to: 48_288,
      length: 0.1,
      age: 0.05,
    };
    expect(nextGlide(halfway, 48_100, 48_576)).toEqual({
      from: 48_144,
      to: 48_576,
      length: 0.05,
      age: 0,
    });
  });

  it("takes no longer than 300 ms after a pause", () => {
    const paused = {
      from: 0,
      to: 288,
      length: 0.1,
      age: 2,
    };
    expect(nextGlide(paused, 288, 576).length).toBe(0.3);
  });

  it("takes at least 4 ms when moves come in a burst", () => {
    const burst = {
      from: 0,
      to: 288,
      length: 0.01,
      age: 0,
    };
    expect(nextGlide(burst, 0, 576).length).toBe(0.004);
  });
});
