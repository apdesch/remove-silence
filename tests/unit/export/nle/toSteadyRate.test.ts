import { describe, expect, it } from "vitest";

import type { UploadedVideo } from "@/lib/media/uploadMedia";

import toSteadyRate from "@/lib/export/nle/toSteadyRate";

const video: UploadedVideo = {
  frameRate: { numerator: 48600, denominator: 1799 },
  nominalFrameRate: { numerator: 30, denominator: 1 },
  isVariableFrameRate: true,
  codec: "h264",
  profile: "High",
  codecTag: "avc1",
  level: 41,
  bitDepth: 8,
  width: 1920,
  height: 1080,
};

describe("toSteadyRate", () => {
  it("is the rate the file claims when editors know it", () => {
    expect(toSteadyRate(video)).toEqual({ numerator: 30, denominator: 1 });
    const nearNtsc = { numerator: 2997, denominator: 100 };
    expect(toSteadyRate({ ...video, nominalFrameRate: nearNtsc }))
      .toEqual({ numerator: 30000, denominator: 1001 });
  });

  it("knows 59.94, which audio files aren't offered", () => {
    const rate = { numerator: 60000, denominator: 1001 };
    expect(toSteadyRate({ ...video, nominalFrameRate: rate })).toEqual(rate);
  });

  it("is the standard rate closest to the average otherwise", () => {
    const phone = {
      ...video,
      frameRate: { numerator: 2990, denominator: 100 },
      nominalFrameRate: { numerator: 120, denominator: 1 },
    };
    expect(toSteadyRate(phone))
      .toEqual({ numerator: 30000, denominator: 1001 });
  });
});
