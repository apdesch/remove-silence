import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { AnalysisRequest } from "@/lib/analysis/handleAnalysisRequest";

import handleAnalysisRequest from "@/lib/analysis/handleAnalysisRequest";
import initialAnalysisState from "@/lib/analysis/initialAnalysisState";
import buildDetectionSettings from "@/lib/detect/buildDetectionSettings";
import defaultDetectionValues from "@/lib/detect/defaultDetectionValues";
import runTool from "@/lib/server/runTool";
import streamPcm from "@/lib/server/streamPcm";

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

// The audio as the page sends it: a start, its bytes in chunks, an end.
const loadSamples = (samples: Float32Array, chunkBytes = 4096) => {
  const bytes = new Uint8Array(samples.buffer);
  const start = handleAnalysisRequest(initialAnalysisState, {
    type: "start",
    sampleRate,
    channels: 1,
  });
  let state = start.state;
  for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
    const chunk = bytes.slice(offset, offset + chunkBytes);
    state = handleAnalysisRequest(state, { type: "chunk", bytes: chunk }).state;
  }
  return handleAnalysisRequest(state, { type: "end" });
};

const load = () => loadSamples(toneThenSilence());

describe("handleAnalysisRequest: load", () => {
  it("replies only once the audio has ended", () => {
    const { reply, state } = handleAnalysisRequest(initialAnalysisState, {
      type: "start",
      sampleRate,
      channels: 1,
    });
    expect(reply).toBeNull();
    const chunk: AnalysisRequest = { type: "chunk", bytes: new Uint8Array(4) };
    expect(handleAnalysisRequest(state, chunk).reply).toBeNull();
  });

  it("measures the audio and replies with its duration and peaks", () => {
    const { state, reply } = load();
    expect(state.levels).toHaveLength(200);
    expect(reply).toMatchObject({ type: "loaded", durationSeconds: 2 });
  });

  it("lists every peak buffer for zero-copy transfer", () => {
    const { reply, transfer } = load();
    if (reply?.type !== "loaded") throw new Error("expected loaded");
    expect(transfer).toHaveLength(reply.peaks.length * 2);
    expect(transfer[0]).toBe(reply.peaks[0]?.minimums.buffer);
  });
});

describe("handleAnalysisRequest: detect", () => {
  it("finds the silence in the loaded audio", () => {
    const { state } = load();
    const request: AnalysisRequest = { type: "detect", requestId: 7, settings };
    const { reply, transfer } = handleAnalysisRequest(state, request);
    // The tone stops dead on frame 25; the 80 Hz filter's click after an
    // abrupt stop holds the first 10 ms window, so the silence starts on 26.
    expect(reply).toEqual({
      type: "detected",
      requestId: 7,
      ranges: [{ start: 26, end: 50 }],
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

const directory = join(tmpdir(), `remove-silence-hearing-${process.pid}`);
const source = join(directory, "hearing.wav");
const hearingRate = { numerator: 25, denominator: 1 };

// Five seconds at 48 kHz: speech-loud 440 Hz, then a pause holding only a
// 25 kHz tone, 440 Hz, a pause holding only a 10 Hz tone, and 440 Hz. Each
// quiet tone is about -33 dB, louder than the -40 dB threshold, so only
// the resample (above) and the 80 Hz filter (below) can make them silence.
const tone = "0.5*sin(2*PI*440*t)";

const expression = [
  `if(lt(t,1),${tone},`,
  "if(lt(t,2),0.03*sin(2*PI*25000*t),",
  `if(lt(t,3),${tone},`,
  "if(lt(t,4),0.03*sin(2*PI*10*t),",
  `${tone}))))`,
].join("");

// The app's own path: ffmpeg's analysis decode, then the analysis worker.
const detectInFile = async () => {
  const signal = new AbortController().signal;
  const response = await streamPcm({
    sourcePath: source,
    signal,
    channels: 1,
    audio: { offsetSamples: 0, hasInvalidSamples: false },
  });
  const samples = new Float32Array(await response.arrayBuffer());
  const { state } = loadSamples(samples);
  const settings = buildDetectionSettings(
    defaultDetectionValues,
    hearingRate,
    5,
  );
  const request: AnalysisRequest = { type: "detect", requestId: 1, settings };
  return handleAnalysisRequest(state, request).reply;
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  const generated = await runTool("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    `aevalsrc='${expression}':s=48000:d=5`,
    source,
  ]);
  if (!generated.ok) throw new Error("ffmpeg couldn't make the test file");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("handleAnalysisRequest: sound outside human hearing", () => {
  // Pauses run frames 25-50 and 75-100; the default pre-head and post-tail
  // trim them, and the filter's click after each abrupt stop adds a frame.
  it("finds both pauses and keeps the tones", async () => {
    expect(await detectInFile()).toEqual({
      type: "detected",
      requestId: 1,
      ranges: [
        { start: 31, end: 47 },
        { start: 81, end: 97 },
      ],
    });
  });
});
