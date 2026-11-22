import { describe, expect, it } from "vitest";
import toFrameRegions from "@/lib/detect/frameRegions";

const fps25 = {
  numerator: 25,
  denominator: 1
};
const fps23976 = {
  numerator: 24000,
  denominator: 1001
};
const settings = {
  preHeadFrames: 3,
  postTailFrames: 5,
  rate: fps25,
  totalFrames: 250
};
const noPadding = {
  ...settings,
  preHeadFrames: 0,
  postTailFrames: 0
};

const regionsFor = (start: number, end: number, overrides = {}) => {
  const run = {
    start,
    end
  };
  return toFrameRegions([run], {
    ...settings,
    ...overrides
  });
};

describe("toFrameRegions", () => {
  it("keeps post tail after speech ends and pre head before it", () => {
    expect(regionsFor(1, 3)).toEqual([{
      start: 30,
      end: 72
    }]);
  });

  it("does not pad at the very start or end of the file", () => {
    expect(regionsFor(0, 2)).toEqual([{
      start: 0,
      end: 47
    }]);
    expect(regionsFor(8, 10)).toEqual([{
      start: 205,
      end: 250
    }]);
  });

  it("drops regions that padding consumes", () => {
    expect(regionsFor(1, 1.2)).toEqual([]);
  });

  it("snaps inward so speech is never cut", () => {
    const snapped = regionsFor(1.01, 2.99, noPadding);
    expect(snapped).toEqual([{
      start: 26,
      end: 74
    }]);
    const at23976 = regionsFor(1, 2, {
      ...noPadding,
      rate: fps23976
    });
    expect(at23976).toEqual([{
      start: 24,
      end: 47
    }]);
  });

  it("clamps regions to the file length", () => {
    expect(regionsFor(9, 11)).toEqual([{
      start: 230,
      end: 250
    }]);
  });

  it("returns no regions for invalid settings", () => {
    const zeroRate = {
      numerator: 0,
      denominator: 1
    };
    expect(regionsFor(1, 3, { rate: zeroRate })).toEqual([]);
    expect(regionsFor(1, 3, { preHeadFrames: -1 })).toEqual([]);
    expect(regionsFor(1, 3, { totalFrames: Number.NaN })).toEqual([]);
  });
});
