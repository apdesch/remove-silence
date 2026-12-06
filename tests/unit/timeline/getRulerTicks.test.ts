import { describe, expect, it } from "vitest";

import getRulerTicks from "@/lib/timeline/getRulerTicks";

const majorFrames = (ticks: readonly { frame: number; isMajor: boolean }[]) => {
  return ticks.filter((tick) => tick.isMajor).map((tick) => tick.frame);
};

describe("getRulerTicks", () => {
  it("labels whole seconds when frames are small on screen", () => {
    const ticks = getRulerTicks({
      timebase: 25,
      pixelsPerFrame: 4,
      firstFrame: 0,
      lastFrame: 100,
    });
    expect(majorFrames(ticks)).toEqual([0, 25, 50, 75, 100]);
  });

  it("labels single frames when zoomed far in", () => {
    const ticks = getRulerTicks({
      timebase: 25,
      pixelsPerFrame: 120,
      firstFrame: 10,
      lastFrame: 12,
    });
    expect(majorFrames(ticks)).toEqual([10, 11, 12]);
  });

  it("keeps labels at least a label's width apart", () => {
    const pixelsPerFrame = 0.05;
    const ticks = getRulerTicks({
      timebase: 30,
      pixelsPerFrame,
      firstFrame: 0,
      lastFrame: 30 * 3600,
    });
    const [first = 0, second = 0] = majorFrames(ticks);
    expect((second - first) * pixelsPerFrame).toBeGreaterThanOrEqual(96);
  });

  it("returns nothing for a view it can't draw", () => {
    const view = { timebase: 25, firstFrame: 0, lastFrame: 10 };
    expect(getRulerTicks({ ...view, pixelsPerFrame: 0 })).toEqual([]);
  });

  it("labels the step it's given instead of the nearest", () => {
    const ticks = getRulerTicks({
      timebase: 25,
      pixelsPerFrame: 4,
      firstFrame: 0,
      lastFrame: 100,
      majorStep: 50,
    });
    expect(majorFrames(ticks)).toEqual([0, 50, 100]);
  });
});
