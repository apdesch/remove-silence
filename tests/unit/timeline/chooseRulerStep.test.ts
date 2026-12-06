import { describe, expect, it } from "vitest";

import chooseRulerStep from "@/lib/timeline/chooseRulerStep";

// At 25 fps the steps run 1, 2, 5, 10 frames, then 25, 50, 125… (1 s, 2 s,
// 5 s…). Labels need 96 px; a denser step waits for 192 px.
const at = (pixelsPerFrame: number, keptStep: number) => {
  return chooseRulerStep({ timebase: 25, pixelsPerFrame, keptStep });
};

describe("chooseRulerStep", () => {
  it("picks the nearest step 96 px apart when none is kept", () => {
    expect(at(4, 0)).toBe(25);
    expect(at(3.8, 0)).toBe(50);
  });

  it("keeps its step while the labels stay 96 px apart", () => {
    expect(at(3.84, 25)).toBe(25);
  });

  it("moves to a sparser step once the labels crowd under 96 px", () => {
    expect(at(3.83, 25)).toBe(50);
  });

  it("keeps a sparser step until a denser one would sit 192 px apart", () => {
    expect(at(4, 50)).toBe(50);
    expect(at(7.67, 50)).toBe(50);
  });

  it("moves to the denser step once its labels sit 192 px apart", () => {
    expect(at(7.68, 50)).toBe(25);
  });

  it("ignores a kept step from another frame rate", () => {
    expect(at(4, 30)).toBe(25);
  });
});
