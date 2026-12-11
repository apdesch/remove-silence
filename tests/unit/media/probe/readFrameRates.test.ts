import { describe, expect, it } from "vitest";

import readFrameRates from "@/lib/media/probe/readFrameRates";

const claiming = (real: string, average = real) => {
  return { r_frame_rate: real, avg_frame_rate: average };
};

// Times as MKV and WebM store them, in whole milliseconds.
const timesAt = (perSecond: number, count: number, start = 0) => {
  return Array.from({ length: count }, (_, frame) => {
    return Math.round((start + frame / perSecond) * 1000) / 1000;
  });
};

const phone = [...timesAt(30, 900), ...timesAt(24, 720, 30)];

describe("readFrameRates", () => {
  it("keeps the rate a steady file claims", () => {
    const times = timesAt(30000 / 1001, 3000, 0.5);
    const rate = { numerator: 30000, denominator: 1001 };
    expect(readFrameRates(claiming("30000/1001"), times)).toEqual({
      frameRate: rate,
      nominalFrameRate: rate,
      isVariableFrameRate: false,
    });
  });

  it("uses the average when that's the one the frames keep", () => {
    const stream = claiming("120/1", "30000/1001");
    const rates = readFrameRates(stream, timesAt(30000 / 1001, 900));
    expect(rates?.frameRate).toEqual({ numerator: 30000, denominator: 1001 });
    expect(rates?.isVariableFrameRate).toBe(false);
  });

  it("sees a rate that varies in a file claiming one", () => {
    expect(readFrameRates(claiming("30/1"), phone)).toEqual({
      frameRate: { numerator: 809500, denominator: 29979 },
      nominalFrameRate: { numerator: 30, denominator: 1 },
      isVariableFrameRate: true,
    });
  });

  it("notices a single dropped frame", () => {
    const times = timesAt(60, 600).filter((_, frame) => frame !== 300);
    const rates = readFrameRates(claiming("60/1"), times);
    expect(rates?.isVariableFrameRate).toBe(true);
  });

  it("measures a recording whose claim can't be right", () => {
    const recording = [0, 0.032, 0.066, 0.099, 0.152, 0.2];
    expect(readFrameRates(claiming("1000/1", "0/0"), recording)).toEqual({
      frameRate: { numerator: 25, denominator: 1 },
      nominalFrameRate: { numerator: 1000, denominator: 1 },
      isVariableFrameRate: true,
    });
  });

  it("counts a nearly still recording at 60", () => {
    const still = [0, 0.5, 0.6, 2];
    const rates = readFrameRates(claiming("1000/1", "0/0"), still);
    expect(rates?.frameRate).toEqual({ numerator: 60, denominator: 1 });
    expect(rates?.isVariableFrameRate).toBe(true);
  });

  it("leaves a steady low rate alone", () => {
    const rates = readFrameRates(claiming("5/1"), timesAt(5, 50));
    expect(rates?.frameRate).toEqual({ numerator: 5, denominator: 1 });
  });

  it("goes by what the file claims when it has no frame times", () => {
    const rates = readFrameRates(claiming("30/1", "27/1"), []);
    expect(rates?.frameRate).toEqual({ numerator: 27, denominator: 1 });
    expect(rates?.isVariableFrameRate).toBe(true);
    expect(readFrameRates(claiming("0/0"), [])).toBeNull();
  });
});
