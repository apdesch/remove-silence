import { describe, expect, it } from "vitest";

import emptyValue from "@/lib/format/emptyValue";
import formatDuration from "@/lib/format/formatDuration";

const brokenNumbers = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  undefined,
  null,
];

describe("formatDuration", () => {
  it("formats minutes and hours", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(99.4)).toBe("1:39");
    expect(formatDuration(768)).toBe("12:48");
    expect(formatDuration(3723)).toBe("1:02:03");
  });

  it("shows the empty value for anything invalid", () => {
    brokenNumbers.forEach((value) => {
      expect(formatDuration(value)).toBe(emptyValue);
    });
    expect(formatDuration(-1)).toBe(emptyValue);
  });
});
