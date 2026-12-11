import { describe, expect, it } from "vitest";

import measureFrames from "@/lib/media/probe/measureFrames";

describe("measureFrames", () => {
  it("averages the rate over the frames' own times", () => {
    expect(measureFrames([0, 0.04, 0.08, 0.16, 0.2])).toEqual({
      rate: { numerator: 20, denominator: 1 },
      seconds: 0.25,
    });
  });

  it("starts at the first frame", () => {
    expect(measureFrames([1.5, 2, 2.5])).toEqual({
      rate: { numerator: 2, denominator: 1 },
      seconds: 1.5,
    });
  });

  it("gives null without two frames at different times", () => {
    expect(measureFrames([])).toBeNull();
    expect(measureFrames([0.5])).toBeNull();
    expect(measureFrames([0.5, 0.5])).toBeNull();
  });
});
