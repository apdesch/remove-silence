import { describe, expect, it } from "vitest";
import framesToSeconds from "@/lib/timecode/framesToSeconds";
import secondsToFrames from "@/lib/timecode/secondsToFrames";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodeToFrames from "@/lib/timecode/timecodeToFrames";

const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps23976: FrameRate = { numerator: 24000, denominator: 1001 };
const fps25: FrameRate = { numerator: 25, denominator: 1 };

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

describe("timecodeToFrames (non-drop-frame)", () => {
  it("parses timecode", () => {
    expect(timecodeToFrames("01:00:00:00", fps24)).toBe(86_400);
    expect(timecodeToFrames(" 00:00:01:12 ", fps24)).toBe(36);
  });

  it("round-trips", () => {
    const frameCounts = Array.from({ length: 500 }, (_, index) => index * 997);
    frameCounts.forEach((frameCount) => {
      const timecode = framesToTimecode(frameCount, fps25) ?? "";
      expect(timecodeToFrames(timecode, fps25)).toBe(frameCount);
    });
  });

  it("rejects malformed or out-of-range timecode", () => {
    expect(timecodeToFrames("00:60:00:00", fps24)).toBeNull();
    expect(timecodeToFrames("00:00:60:00", fps24)).toBeNull();
    expect(timecodeToFrames("00:00:00:24", fps24)).toBeNull();
    expect(timecodeToFrames("24:00:00:00", fps24)).toBeNull();
    expect(timecodeToFrames("1:00:00:00", fps24)).toBeNull();
    expect(timecodeToFrames("not timecode", fps24)).toBeNull();
  });
});

describe("seconds and frames", () => {
  it("converts using the exact rate", () => {
    expect(secondsToFrames(1, fps23976)).toBe(24);
    expect(framesToSeconds(24, fps23976)).toBeCloseTo(1.001, 6);
    expect(secondsToFrames(2, fps25)).toBe(50);
  });
});
