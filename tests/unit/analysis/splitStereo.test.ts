import { describe, expect, it } from "vitest";

import handleAnalysisRequest from "@/lib/analysis/handleAnalysisRequest";
import initialAnalysisState from "@/lib/analysis/initialAnalysisState";
import splitStereo from "@/lib/analysis/splitStereo";
import describeChannels from "@/lib/media/describeChannels";

describe("splitStereo", () => {
  it("separates the sides and averages them for detection", () => {
    const { left, right, mix } = splitStereo(
      Float32Array.from([0.5, -0.5, 1, 0]),
    );
    expect(Array.from(left)).toEqual([0.5, 1]);
    expect(Array.from(right)).toEqual([-0.5, 0]);
    expect(Array.from(mix)).toEqual([0, 0.5]);
  });
});

describe("loading stereo audio", () => {
  it("gives the timeline a lane per side", () => {
    const samples = new Float32Array(16_000 * 2).fill(0.25);
    const result = handleAnalysisRequest(initialAnalysisState, {
      type: "load",
      samples,
      sampleRate: 16_000,
      channels: 2,
    });
    if (result.reply.type !== "loaded") throw new Error("not loaded");
    expect(result.reply.lanePeaks).toHaveLength(2);
    expect(result.reply.durationSeconds).toBe(1);
  });
});

describe("describeChannels", () => {
  it("names mono and stereo, and says when more are mixed", () => {
    expect(describeChannels(1)).toBe("Mono");
    expect(describeChannels(2)).toBe("Stereo");
    expect(describeChannels(6)).toBe("6 ch · shown mixed");
  });
});
