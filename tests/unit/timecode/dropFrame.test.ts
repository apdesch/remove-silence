import { describe, expect, it } from "vitest";
import isDropFrameRate from "@/lib/timecode/isDropFrameRate";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodeToFrames from "@/lib/timecode/timecodeToFrames";

const fps2997: FrameRate = { numerator: 30000, denominator: 1001 };
const fps5994: FrameRate = { numerator: 60000, denominator: 1001 };
const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps30: FrameRate = { numerator: 30, denominator: 1 };
const dropFrame = { dropFrame: true };

describe("isDropFrameRate", () => {
  it("accepts only 29.97 and 59.94", () => {
    expect(isDropFrameRate(fps2997)).toBe(true);
    expect(isDropFrameRate(fps5994)).toBe(true);
    expect(isDropFrameRate({ numerator: 2997, denominator: 100 })).toBe(true);
    expect(isDropFrameRate(fps30)).toBe(false);
    expect(isDropFrameRate(fps24)).toBe(false);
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

describe("timecodeToFrames (drop-frame)", () => {
  it("parses semicolon timecode", () => {
    expect(timecodeToFrames("00:01:00;02", fps2997)).toBe(1800);
    expect(timecodeToFrames("00:10:00;00", fps2997)).toBe(17_982);
    expect(timecodeToFrames("01:00:00;00", fps5994)).toBe(215_784);
  });

  it("rejects labels that drop-frame skips", () => {
    expect(timecodeToFrames("00:01:00;00", fps2997)).toBeNull();
    expect(timecodeToFrames("00:01:00;01", fps2997)).toBeNull();
    expect(timecodeToFrames("00:01:00;03", fps5994)).toBeNull();
  });

  it("rejects semicolon timecode at non-drop rates", () => {
    expect(timecodeToFrames("00:00:10;00", fps24)).toBeNull();
  });

  it("round-trips across two hours at both rates", () => {
    const frameCounts = Array.from({ length: 800 }, (_, index) => index * 541);
    [fps2997, fps5994].forEach((rate) => {
      frameCounts.forEach((frameCount) => {
        const timecode = framesToTimecode(frameCount, rate, dropFrame) ?? "";
        expect(timecodeToFrames(timecode, rate)).toBe(frameCount);
      });
    });
  });
});
