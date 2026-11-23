import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AnalysisReply,
  AnalysisRequest,
} from "@/lib/analysis/handleAnalysisRequest";
import type { DetectionSettings } from "@/lib/detect/detectSilence";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

type Analysis =
  | { status: "loading" }
  | { status: "ready"; peaks: readonly PeakLevel[] }
  | { status: "failed" };
type Ranges = readonly FrameRange[] | null;

const fetchSamples = async (mediaId: string) => {
  const response = await fetch(`/api/media/${mediaId}/pcm`);
  const sampleRate = Number(response.headers.get("x-sample-rate"));
  const isUsable = response.ok && Number.isSafeInteger(sampleRate);
  if (!isUsable || sampleRate <= 0) throw new Error("pcm-unavailable");
  const samples = new Float32Array(await response.arrayBuffer());
  return { samples, sampleRate };
};

const loadIntoWorker = async (mediaId: string, worker: Worker) => {
  const { samples, sampleRate } = await fetchSamples(mediaId);
  const request: AnalysisRequest = { type: "load", samples, sampleRate };
  worker.postMessage(request, [samples.buffer]);
};

const startWorker = () => {
  const url = new URL("../../workers/analysis.worker.ts", import.meta.url);
  return new Worker(url, { type: "module" });
};

type ReplyTargets = {
  setAnalysis: (analysis: Analysis) => void;
  setRanges: (ranges: Ranges) => void;
  latestRequest: { current: number };
};

const toReplyHandler = (targets: ReplyTargets) => {
  return (event: MessageEvent<AnalysisReply>) => {
    const reply = event.data;
    if (reply.type === "loaded") {
      targets.setAnalysis({ status: "ready", peaks: reply.peaks });
      return;
    }
    const isLatest = reply.requestId === targets.latestRequest.current;
    if (reply.type === "detected" && isLatest) targets.setRanges(reply.ranges);
  };
};

const startAnalysis = (mediaId: string, targets: ReplyTargets) => {
  const worker = startWorker();
  const fail = () => targets.setAnalysis({ status: "failed" });
  worker.addEventListener("message", toReplyHandler(targets));
  worker.addEventListener("error", fail);
  loadIntoWorker(mediaId, worker).catch(fail);
  return worker;
};

// One worker per open file: it loads the audio once, then answers detect
// requests. Replies to an older request are ignored, so a fast slider drag
// always ends on the latest settings.
const useAnalysis = (mediaId: string) => {
  const [analysis, setAnalysis] = useState<Analysis>({ status: "loading" });
  const [ranges, setRanges] = useState<Ranges>(null);
  const workerRef = useRef<Worker | null>(null);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    const latestRequest = latestRequestRef;
    const targets = { setAnalysis, setRanges, latestRequest };
    const worker = startAnalysis(mediaId, targets);
    workerRef.current = worker;
    return () => worker.terminate();
  }, [mediaId]);

  const detect = useCallback((settings: DetectionSettings) => {
    latestRequestRef.current += 1;
    const requestId = latestRequestRef.current;
    workerRef.current?.postMessage({ type: "detect", requestId, settings });
  }, []);

  return { analysis, ranges, detect };
};

export type { Analysis, Ranges };
export default useAnalysis;
