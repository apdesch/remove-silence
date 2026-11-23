import { describe, expect, it } from "vitest";
import handleAnalysisRequest, {
  INITIAL_ANALYSIS_STATE
} from "@/lib/analysis/handleAnalysisRequest";

const SAMPLE_RATE = 16_000;
const settings = {
  thresholdDb: -40,
  minimumSeconds: 0.2,
  preHeadFrames: 0,
  postTailFrames: 0,
  rate: {
    numerator: 25,
    denominator: 1
  },
  totalFrames: 50
};

const toneThenSilence = () => {
  return Float32Array.from({ length: SAMPLE_RATE * 2 }, (_, index) => {
    if (index >= SAMPLE_RATE) return 0;
    return 0.5 * Math.sin((2 * Math.PI * 440 * index) / SAMPLE_RATE);
  });
};

const load = () => {
  return handleAnalysisRequest(INITIAL_ANALYSIS_STATE, {
    type: "load",
    samples: toneThenSilence(),
    sampleRate: SAMPLE_RATE
  });
};

describe("handleAnalysisRequest: load", () => {
  it("measures the audio and replies with its duration and peaks", () => {
    const { state, reply } = load();
    expect(state.levels).toHaveLength(200);
    expect(reply).toMatchObject({
      type: "loaded",
      durationSeconds: 2
    });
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
    const request = {
      type: "detect",
      requestId: 7,
      settings
    } as const;
    const { reply, transfer } = handleAnalysisRequest(state, request);
    expect(reply).toEqual({
      type: "detected",
      requestId: 7,
      ranges: [{
        start: 25,
        end: 50
      }]
    });
    expect(transfer).toEqual([]);
  });

  it("keeps the measured audio between requests", () => {
    const { state } = load();
    const request = {
      type: "detect",
      requestId: 1,
      settings
    } as const;
    expect(handleAnalysisRequest(state, request).state).toBe(state);
  });

  it("reports when no audio has been loaded", () => {
    const request = {
      type: "detect",
      requestId: 3,
      settings
    } as const;
    const { reply } = handleAnalysisRequest(INITIAL_ANALYSIS_STATE, request);
    expect(reply).toEqual({
      type: "error",
      requestId: 3,
      error: "not-loaded"
    });
  });
});
