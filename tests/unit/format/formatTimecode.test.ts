import { describe, expect, it } from "vitest";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import formatTimecode from "@/lib/format/formatTimecode";

const timecodePlaceholder = "--:--:--:--";
const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps2997: FrameRate = { numerator: 30000, denominator: 1001 };
const dropFrame = { dropFrame: true };

const brokenNumbers = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  undefined,
  null,
];

describe("formatTimecode", () => {
  it("formats valid frame counts", () => {
    expect(formatTimecode(86_400, fps24)).toBe("01:00:00:00");
    expect(formatTimecode(1800, fps2997, dropFrame)).toBe("00:01:00;02");
  });

  it("shows the placeholder for anything invalid", () => {
    brokenNumbers.forEach((value) => {
      expect(formatTimecode(value, fps24)).toBe(timecodePlaceholder);
    });
    expect(formatTimecode(-5, fps24)).toBe(timecodePlaceholder);
    expect(formatTimecode(10, null)).toBe(timecodePlaceholder);
    expect(formatTimecode(10, fps24, dropFrame)).toBe(timecodePlaceholder);
  });
});
