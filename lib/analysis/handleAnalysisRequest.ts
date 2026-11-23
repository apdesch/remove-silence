import detectSilence, {
  type DetectionSettings
} from "@/lib/detect/detectSilence";
import type { FrameRange } from "@/lib/detect/frameRegions";
import { computeWindowLevels } from "@/lib/detect/levels";
import { buildPeakPyramid, type PeakLevel } from "@/lib/waveform/peaks";

type AnalysisRequest =
  | Readonly<{ type: "load"; samples: Float32Array; sampleRate: number }>
  | Readonly<{
      type: "detect";
      requestId: number;
      settings: DetectionSettings;
    }>;
type AnalysisReply =
  | Readonly<{
      type: "loaded";
      durationSeconds: number;
      peaks: readonly PeakLevel[];
    }>
  | Readonly<{
      type: "detected";
      requestId: number;
      ranges: readonly FrameRange[];
    }>
  | Readonly<{ type: "error"; requestId: number; error: "not-loaded" }>;
type AnalysisState = Readonly<{ levels: Float32Array | null }>;
type AnalysisResult = Readonly<{
  state: AnalysisState;
  reply: AnalysisReply;
  transfer: readonly ArrayBuffer[];
}>;
type LoadRequest = Extract<AnalysisRequest, { type: "load" }>;
type DetectRequest = Extract<AnalysisRequest, { type: "detect" }>;

const INITIAL_ANALYSIS_STATE: AnalysisState = { levels: null };

const peakBuffers = (peaks: readonly PeakLevel[]) => {
  return peaks.flatMap((level) => {
    return [level.minimums.buffer, level.maximums.buffer] as ArrayBuffer[];
  });
};

const loadAudio = ({ samples, sampleRate }: LoadRequest): AnalysisResult => {
  const peaks = buildPeakPyramid(samples);
  const reply = {
    type: "loaded",
    durationSeconds: sampleRate > 0 ? samples.length / sampleRate : 0,
    peaks
  } as const;
  return {
    state: { levels: computeWindowLevels(samples, sampleRate) },
    reply,
    transfer: peakBuffers(peaks)
  };
};

const replyOnly = (state: AnalysisState, reply: AnalysisReply) => {
  return {
    state,
    reply,
    transfer: []
  };
};

const detect = (state: AnalysisState, request: DetectRequest) => {
  const { requestId, settings } = request;

  if (!state.levels) {
    return replyOnly(state, {
      type: "error",
      requestId,
      error: "not-loaded"
    });
  }

  const ranges = detectSilence(state.levels, settings);
  return replyOnly(state, {
    type: "detected",
    requestId,
    ranges
  });
};

const handleAnalysisRequest = (
  state: AnalysisState,
  request: AnalysisRequest
): AnalysisResult => {
  if (request.type === "load") return loadAudio(request);
  return detect(state, request);
};

export type { AnalysisReply, AnalysisRequest };
export { INITIAL_ANALYSIS_STATE };
export default handleAnalysisRequest;
