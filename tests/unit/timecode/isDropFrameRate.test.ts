import { describe, expect, it } from "vitest";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import isDropFrameRate from "@/lib/timecode/isDropFrameRate";

const fps2997: FrameRate = { numerator: 30000, denominator: 1001 };
const fps5994: FrameRate = { numerator: 60000, denominator: 1001 };
const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps30: FrameRate = { numerator: 30, denominator: 1 };

describe("isDropFrameRate", () => {
  it("accepts only 29.97 and 59.94", () => {
    expect(isDropFrameRate(fps2997)).toBe(true);
    expect(isDropFrameRate(fps5994)).toBe(true);
    expect(isDropFrameRate({ numerator: 2997, denominator: 100 })).toBe(true);
    expect(isDropFrameRate(fps30)).toBe(false);
    expect(isDropFrameRate(fps24)).toBe(false);
  });
});
