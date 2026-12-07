import { describe, expect, it } from "vitest";

import meterDeflection from "@/lib/meter/meterDeflection";

describe("meterDeflection", () => {
  it("fills the whole meter at full scale", () => {
    expect(meterDeflection(0)).toBe(1);
  });

  it("follows the IEC scale's marks", () => {
    expect(meterDeflection(-6)).toBeCloseTo(0.85, 10);
    expect(meterDeflection(-18)).toBeCloseTo(0.55, 10);
    expect(meterDeflection(-20)).toBeCloseTo(0.5, 10);
    expect(meterDeflection(-30)).toBeCloseTo(0.3, 10);
    expect(meterDeflection(-40)).toBeCloseTo(0.15, 10);
    expect(meterDeflection(-50)).toBeCloseTo(0.075, 10);
    expect(meterDeflection(-60)).toBeCloseTo(0.025, 10);
  });

  it("stays inside the meter above full scale and below its floor", () => {
    expect(meterDeflection(3)).toBe(1);
    expect(meterDeflection(-70)).toBe(0);
    expect(meterDeflection(-80)).toBe(0);
  });

  it("reads silence and junk as empty", () => {
    expect(meterDeflection(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(meterDeflection(Number.NaN)).toBe(0);
  });
});
