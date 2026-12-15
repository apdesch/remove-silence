import { describe, expect, it } from "vitest";

import type { DetectionSettings } from "@/lib/detect/detectSilence";

import detectSilence from "@/lib/detect/detectSilence";

// Three seconds of video at 25 fps.
const settings: DetectionSettings = {
  thresholdDb: -40,
  minimumSeconds: 0.48,
  preHeadFrames: 3,
  postTailFrames: 5,
  rate: { numerator: 25, denominator: 1 },
  totalFrames: 75,
};

// Audio levels, one per 10 ms: speech, then a pause.
const makeLevels = (speechWindows: number, silentWindows: number) => {
  const speech = Array.from({ length: speechWindows }, () => -20);
  const silence = Array.from({ length: silentWindows }, () => -120);
  return Float32Array.from([...speech, ...silence]);
};

describe("detectSilence", () => {
  it("finds a silence that ends the file", () => {
    expect(detectSilence(makeLevels(100, 200), settings))
      .toEqual([{ start: 30, end: 75 }]);
  });

  it("adds nothing when the audio lasts as long as the video", () => {
    expect(detectSilence(makeLevels(300, 0), settings)).toEqual([]);
    expect(detectSilence(makeLevels(310, 0), settings)).toEqual([]);
  });

  describe("when the audio ends before the video", () => {
    it("carries a silence at the audio's end to the last frame", () => {
      expect(detectSilence(makeLevels(100, 50), settings))
        .toEqual([{ start: 30, end: 75 }]);
    });

    it("counts the rest as silence after sound up to the end", () => {
      expect(detectSilence(makeLevels(100, 0), settings))
        .toEqual([{ start: 30, end: 75 }]);
    });

    it("leaves a rest shorter than the minimum", () => {
      expect(detectSilence(makeLevels(260, 0), settings)).toEqual([]);
    });

    it("reaches the last frame at a fractional rate", () => {
      const rate = { numerator: 30_000, denominator: 1001 };
      const changes = { rate, totalFrames: 90 };
      expect(detectSilence(makeLevels(100, 0), { ...settings, ...changes }))
        .toEqual([{ start: 35, end: 90 }]);
    });
  });
});
