import type { DetectionSettings } from "@/lib/detect/detectSilence";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { AnalysisState } from "./initialAnalysisState";

import computeWindowLevels from "@/lib/detect/computeWindowLevels";
import detectSilence from "@/lib/detect/detectSilence";
import filterBelowSpeech from "@/lib/detect/filterBelowSpeech";
import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";

import splitStereo from "./splitStereo";

type LoadRequest = Readonly<{
  type: "load";
  samples: Float32Array;
  sampleRate: number;
  channels: number;
}>;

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
  | Readonly<{ type: "error"; requestId: number; error: "not-loaded" }>;

type AnalysisResult = Readonly<{
  state: AnalysisState;
  reply: AnalysisReply;
  transfer: readonly ArrayBuffer[];
}>;

const peakBuffers = (pyramids: readonly (readonly PeakLevel[])[]) => {
  const buffers = pyramids.flat().flatMap((level) => {
    return [level.minimums.buffer, level.maximums.buffer];
  });
  return [...new Set(buffers)];
};

// Stereo arrives interleaved: the timeline gets a lane per side, while
// detection and the stage use their mix.
const readChannels = (samples: Float32Array, channels: number) => {
  if (channels !== 2) {
    const peaks = buildPeakPyramid(samples);
    return { mix: samples, peaks, lanePeaks: [peaks] };
  }
  const { left, right, mix } = splitStereo(samples);
  const lanePeaks = [buildPeakPyramid(left), buildPeakPyramid(right)];
  return { mix, peaks: buildPeakPyramid(mix), lanePeaks };
};

const loadAudio = (request: LoadRequest): AnalysisResult => {
  const { samples, sampleRate, channels } = request;
  const { mix, peaks, lanePeaks } = readChannels(samples, channels);
  const reply: AnalysisReply = {
    type: "loaded",
    durationSeconds: sampleRate > 0 ? mix.length / sampleRate : 0,
    peaks,
    lanePeaks,
  };
  const heard = filterBelowSpeech(mix, sampleRate);
  return {
    state: { levels: computeWindowLevels(heard, sampleRate) },
    reply,
    transfer: peakBuffers([peaks, ...lanePeaks]),
  };
};

const replyOnly = (state: AnalysisState, reply: AnalysisReply) => {
  return { state, reply, transfer: [] };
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

const handleAnalysisRequest = (
  state: AnalysisState,
  request: AnalysisRequest,
): AnalysisResult => {
  if (request.type === "load") return loadAudio(request);
  return detect(state, request);
};

export type { AnalysisReply, AnalysisRequest };
export default handleAnalysisRequest;
