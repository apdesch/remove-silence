import { describe, expect, it } from "vitest";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import framesToTimecode from "@/lib/timecode/framesToTimecode";

const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps23976: FrameRate = { numerator: 24000, denominator: 1001 };
const fps25: FrameRate = { numerator: 25, denominator: 1 };
const fps2997: FrameRate = { numerator: 30000, denominator: 1001 };
const fps5994: FrameRate = { numerator: 60000, denominator: 1001 };
const fps30: FrameRate = { numerator: 30, denominator: 1 };
const dropFrame = { dropFrame: true };

describe("framesToTimecode (non-drop-frame)", () => {
  it("formats frame counts", () => {
    expect(framesToTimecode(0, fps24)).toBe("00:00:00:00");
    expect(framesToTimecode(23, fps24)).toBe("00:00:00:23");
    expect(framesToTimecode(24, fps24)).toBe("00:00:01:00");
    expect(framesToTimecode(90_000, fps25)).toBe("01:00:00:00");
  });

  it("counts 23.976 on a 24-frame timebase", () => {
    expect(framesToTimecode(86_400, fps23976)).toBe("01:00:00:00");
  });

  it("wraps at 24 hours", () => {
    const framesPerDay = 24 * 3600 * 24;
    expect(framesToTimecode(framesPerDay - 1, fps24)).toBe("23:59:59:23");
    expect(framesToTimecode(framesPerDay, fps24)).toBe("00:00:00:00");
  });

  it("returns null for invalid input", () => {
    expect(framesToTimecode(-1, fps24)).toBeNull();
    expect(framesToTimecode(1.5, fps24)).toBeNull();
    expect(framesToTimecode(Number.NaN, fps24)).toBeNull();
    expect(framesToTimecode(10, { numerator: 0, denominator: 1 })).toBeNull();
  });
});

describe("framesToTimecode (drop-frame)", () => {
  it("skips two labels each minute at 29.97", () => {
    expect(framesToTimecode(1799, fps2997, dropFrame)).toBe("00:00:59;29");
    expect(framesToTimecode(1800, fps2997, dropFrame)).toBe("00:01:00;02");
  });

  it("keeps every tenth minute at 29.97", () => {
    expect(framesToTimecode(17_982, fps2997, dropFrame)).toBe("00:10:00;00");
    expect(framesToTimecode(107_892, fps2997, dropFrame)).toBe("01:00:00;00");
  });

  it("skips four labels each minute at 59.94", () => {
    expect(framesToTimecode(3600, fps5994, dropFrame)).toBe("00:01:00;04");
    expect(framesToTimecode(215_784, fps5994, dropFrame)).toBe("01:00:00;00");
  });

  it("returns null for rates that cannot drop frames", () => {
    expect(framesToTimecode(100, fps24, dropFrame)).toBeNull();
    expect(framesToTimecode(100, fps30, dropFrame)).toBeNull();
  });

  it("formats 29.97 as non-drop-frame when asked", () => {
    expect(framesToTimecode(1800, fps2997)).toBe("00:01:00:00");
  });
});
