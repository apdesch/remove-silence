import { describe, expect, it } from "vitest";
import toFrameRegions from "@/lib/detect/frameRegions";

const fps25 = { numerator: 25, denominator: 1 };
const fps23976 = { numerator: 24000, denominator: 1001 };
const settings = { preHeadFrames: 3, postTailFrames: 5, rate: fps25, totalFrames: 250 };
const noPadding = { ...settings, preHeadFrames: 0, postTailFrames: 0 };

describe("toFrameRegions", () => {
  it("keeps post tail after speech ends and pre head before it starts", () => {
    expect(toFrameRegions([{ start: 1, end: 3 }], settings)).toEqual([{ start: 30, end: 72 }]);
  });

  it("does not pad at the very start or end of the file", () => {
    expect(toFrameRegions([{ start: 0, end: 2 }], settings)).toEqual([{ start: 0, end: 47 }]);
    expect(toFrameRegions([{ start: 8, end: 10 }], settings)).toEqual([{ start: 205, end: 250 }]);
  });

  it("drops regions that padding consumes", () => {
    expect(toFrameRegions([{ start: 1, end: 1.2 }], settings)).toEqual([]);
  });

  it("snaps inward so speech is never cut", () => {
    expect(toFrameRegions([{ start: 1.01, end: 2.99 }], noPadding)).toEqual([{ start: 26, end: 74 }]);
    expect(toFrameRegions([{ start: 1, end: 2 }], { ...noPadding, rate: fps23976 })).toEqual([{ start: 24, end: 47 }]);
  });

  it("clamps regions to the file length", () => {
    expect(toFrameRegions([{ start: 9, end: 11 }], settings)).toEqual([{ start: 230, end: 250 }]);
  });

  it("returns no regions for invalid settings", () => {
    expect(toFrameRegions([{ start: 1, end: 3 }], { ...settings, rate: { numerator: 0, denominator: 1 } })).toEqual([]);
    expect(toFrameRegions([{ start: 1, end: 3 }], { ...settings, preHeadFrames: -1 })).toEqual([]);
    expect(toFrameRegions([{ start: 1, end: 3 }], { ...settings, totalFrames: Number.NaN })).toEqual([]);
  });
});
