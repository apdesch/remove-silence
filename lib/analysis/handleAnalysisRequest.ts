import type { DetectionSettings } from "@/lib/detect/detectSilence";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { AnalysisState } from "./initialAnalysisState";

import detectSilence from "@/lib/detect/detectSilence";

import createAudioLoader from "./createAudioLoader";

// The audio streams in: a start with its format, its bytes in chunks as
// they arrive, then an end.
type LoadRequest =
  | Readonly<{ type: "start"; sampleRate: number; channels: number }>
  | Readonly<{ type: "chunk"; bytes: Uint8Array }>
  | Readonly<{ type: "end" }>;

type DetectRequest = Readonly<{
  type: "detect";
  requestId: number;
  settings: DetectionSettings;
}>;

type AnalysisRequest = LoadRequest | DetectRequest;

type AnalysisReply =
  | Readonly<{
      type: "loaded";
      durationSeconds: number;
      peaks: readonly PeakLevel[];
      lanePeaks: readonly (readonly PeakLevel[])[];
    }>
  | Readonly<{
      type: "detected";
      requestId: number;
      ranges: readonly FrameRange[];
    }>
  | Readonly<{ type: "error"; requestId: number; error: "not-loaded" }>
  | Readonly<{ type: "failed" }>;

type AnalysisResult = Readonly<{
  state: AnalysisState;
  // Null while the audio streams in: only its end replies.
  reply: AnalysisReply | null;
  transfer: readonly ArrayBuffer[];
}>;

const peakBuffers = (pyramids: readonly (readonly PeakLevel[])[]) => {
  const buffers = pyramids.flat().flatMap((level) => {
    return [level.minimums.buffer, level.maximums.buffer];
  });
  return [...new Set(buffers)];
};

const startLoad = (sampleRate: number, channels: number) => {
  const loader = createAudioLoader(sampleRate, channels);
  return { levels: null, loader };
};

const finishLoad = (state: AnalysisState): AnalysisResult | null => {
  if (!state.loader) return null;
  const { levels, ...loaded } = state.loader.finish();
  return {
    state: { levels, loader: null },
    reply: { type: "loaded", ...loaded },
    transfer: peakBuffers([loaded.peaks, ...loaded.lanePeaks]),
  };
};

const replyOnly = (state: AnalysisState, reply: AnalysisReply) => {
  return { state, reply, transfer: [] };
};

const replyNone = (state: AnalysisState): AnalysisResult => {
  return { state, reply: null, transfer: [] };
};

const detect = (state: AnalysisState, request: DetectRequest) => {
  const { requestId, settings } = request;

  if (!state.levels) {
    return replyOnly(state, {
      type: "error",
      requestId,
      error: "not-loaded",
    });
  }

  const ranges = detectSilence(state.levels, settings);
  return replyOnly(state, { type: "detected", requestId, ranges });
};

const load = (state: AnalysisState, request: LoadRequest) => {
  if (request.type === "start") {
    const { sampleRate, channels } = request;
    return replyNone(startLoad(sampleRate, channels));
  }
  if (request.type === "chunk") {
    state.loader?.push(request.bytes);
    return replyNone(state);
  }
  return finishLoad(state) ?? replyNone(state);
};

const handleAnalysisRequest = (
  state: AnalysisState,
  request: AnalysisRequest,
): AnalysisResult => {
  if (request.type === "detect") return detect(state, request);
  return load(state, request);
};

export type { AnalysisReply, AnalysisRequest };
export default handleAnalysisRequest;
