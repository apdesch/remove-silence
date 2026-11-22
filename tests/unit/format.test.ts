import { describe, expect, it } from "vitest";
import {
  EMPTY_VALUE,
  TIMECODE_PLACEHOLDER,
  formatDecibels,
  formatDuration,
  formatTimecode
} from "@/lib/format";
import type { FrameRate } from "@/lib/timecode/frameRate";

const fps24: FrameRate = {
  numerator: 24,
  denominator: 1
};
const fps2997: FrameRate = {
  numerator: 30000,
  denominator: 1001
};
const dropFrame = { dropFrame: true };
const brokenNumbers = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  undefined,
  null
];

describe("formatTimecode", () => {
  it("formats valid frame counts", () => {
    expect(formatTimecode(86_400, fps24)).toBe("01:00:00:00");
    expect(formatTimecode(1800, fps2997, dropFrame)).toBe("00:01:00;02");
  });

  it("shows the placeholder for anything invalid", () => {
    brokenNumbers.forEach((value) => {
      expect(formatTimecode(value, fps24)).toBe(TIMECODE_PLACEHOLDER);
    });
    expect(formatTimecode(-5, fps24)).toBe(TIMECODE_PLACEHOLDER);
    expect(formatTimecode(10, null)).toBe(TIMECODE_PLACEHOLDER);
    expect(formatTimecode(10, fps24, dropFrame)).toBe(TIMECODE_PLACEHOLDER);
  });
});

describe("formatDuration", () => {
  it("formats minutes and hours", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(99.4)).toBe("1:39");
    expect(formatDuration(768)).toBe("12:48");
    expect(formatDuration(3723)).toBe("1:02:03");
  });

  it("shows the empty value for anything invalid", () => {
    brokenNumbers.forEach((value) => {
      expect(formatDuration(value)).toBe(EMPTY_VALUE);
    });
    expect(formatDuration(-1)).toBe(EMPTY_VALUE);
  });
});

describe("formatDecibels", () => {
  it("formats to one decimal", () => {
    expect(formatDecibels(-38)).toBe("-38.0 dB");
    expect(formatDecibels(-35.64)).toBe("-35.6 dB");
  });

  it("never shows negative zero", () => {
    expect(formatDecibels(-0.04)).toBe("0.0 dB");
  });

  it("shows the empty value for anything invalid", () => {
    brokenNumbers.forEach((value) => {
      expect(formatDecibels(value)).toBe(EMPTY_VALUE);
    });
  });
});
