import { describe, expect, it } from "vitest";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodeToFrames from "@/lib/timecode/timecodeToFrames";

const fps24: FrameRate = { numerator: 24, denominator: 1 };
const fps25: FrameRate = { numerator: 25, denominator: 1 };
const fps2997: FrameRate = { numerator: 30000, denominator: 1001 };
const fps5994: FrameRate = { numerator: 60000, denominator: 1001 };
const dropFrame = { dropFrame: true };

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
