import { describe, expect, it } from "vitest";

import type { AnalysisRequest } from "@/lib/analysis/handleAnalysisRequest";

import handleAnalysisRequest from "@/lib/analysis/handleAnalysisRequest";
import initialAnalysisState from "@/lib/analysis/initialAnalysisState";

const sampleRate = 16_000;

const settings = {
  thresholdDb: -40,
  minimumSeconds: 0.2,
  preHeadFrames: 0,
  postTailFrames: 0,
  rate: { numerator: 25, denominator: 1 },
  totalFrames: 50,
};

const toneThenSilence = () => {
  return Float32Array.from({ length: sampleRate * 2 }, (_, index) => {
    if (index >= sampleRate) return 0;
    return 0.5 * Math.sin((2 * Math.PI * 440 * index) / sampleRate);
  });
};

const load = () => {
  return handleAnalysisRequest(initialAnalysisState, {
    type: "load",
    samples: toneThenSilence(),
    sampleRate: sampleRate,
    channels: 1,
  });
};

describe("handleAnalysisRequest: load", () => {
  it("measures the audio and replies with its duration and peaks", () => {
    const { state, reply } = load();
    expect(state.levels).toHaveLength(200);
    expect(reply).toMatchObject({ type: "loaded", durationSeconds: 2 });
  });

  it("lists every peak buffer for zero-copy transfer", () => {
    const { reply, transfer } = load();
    if (reply.type !== "loaded") throw new Error("expected loaded");
    expect(transfer).toHaveLength(reply.peaks.length * 2);
    expect(transfer[0]).toBe(reply.peaks[0]?.minimums.buffer);
  });
});

describe("handleAnalysisRequest: detect", () => {
  it("finds the silence in the loaded audio", () => {
    const { state } = load();
    const request: AnalysisRequest = { type: "detect", requestId: 7, settings };
    const { reply, transfer } = handleAnalysisRequest(state, request);
    expect(reply).toEqual({
      type: "detected",
      requestId: 7,
      ranges: [{ start: 25, end: 50 }],
    });
    expect(transfer).toEqual([]);
  });

  it("keeps the measured audio between requests", () => {
    const { state } = load();
    const request: AnalysisRequest = { type: "detect", requestId: 1, settings };
    expect(handleAnalysisRequest(state, request).state).toBe(state);
  });

  it("reports when no audio has been loaded", () => {
    const request: AnalysisRequest = { type: "detect", requestId: 3, settings };
    const { reply } = handleAnalysisRequest(initialAnalysisState, request);
    expect(reply).toEqual({ type: "error", requestId: 3, error: "not-loaded" });
  });
});
