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
  | {
      status: "ready";
      peaks: readonly PeakLevel[];
      lanePeaks: readonly (readonly PeakLevel[])[];
    }
  | { status: "failed" };
type Ranges = readonly FrameRange[] | null;

const fetchSamples = async (mediaId: string, channels: number) => {
  const url = `/api/media/${mediaId}/pcm?channels=${channels}`;
  const response = await fetch(url);
  const sampleRate = Number(response.headers.get("x-sample-rate"));
  const isUsable = response.ok && Number.isSafeInteger(sampleRate);
  if (!isUsable || sampleRate <= 0) throw new Error("pcm-unavailable");
  const samples = new Float32Array(await response.arrayBuffer());
  return { samples, sampleRate };
};

const loadIntoWorker = async (
  mediaId: string,
  channels: number,
  worker: Worker,
) => {
  const { samples, sampleRate } = await fetchSamples(mediaId, channels);
  const request: AnalysisRequest = {
    type: "load",
    samples,
    sampleRate,
    channels,
  };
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
      const { peaks, lanePeaks } = reply;
      targets.setAnalysis({ status: "ready", peaks, lanePeaks });
      return;
    }
    const isLatest = reply.requestId === targets.latestRequest.current;
    if (reply.type === "detected" && isLatest) targets.setRanges(reply.ranges);
  };
};

// Stereo files are read as two channels so the timeline can draw a lane
// per side; everything else is read mixed to mono.
const startAnalysis = (
  mediaId: string,
  channels: number,
  targets: ReplyTargets,
) => {
  const worker = startWorker();
  const fail = () => targets.setAnalysis({ status: "failed" });
  worker.addEventListener("message", toReplyHandler(targets));
  worker.addEventListener("error", fail);
  loadIntoWorker(mediaId, channels, worker).catch(fail);
  return worker;
};

// One worker per open file: it loads the audio once, then answers detect
// requests. Replies to an older request are ignored, so a fast slider drag
// always ends on the latest settings.
const useAnalysis = (mediaId: string, channels: number) => {
  const [analysis, setAnalysis] = useState<Analysis>({ status: "loading" });
  const [ranges, setRanges] = useState<Ranges>(null);
  const workerRef = useRef<Worker | null>(null);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    const latestRequest = latestRequestRef;
    const targets = { setAnalysis, setRanges, latestRequest };
    const worker = startAnalysis(mediaId, channels, targets);
    workerRef.current = worker;
    return () => worker.terminate();
  }, [mediaId, channels]);

  const detect = useCallback((settings: DetectionSettings) => {
    latestRequestRef.current += 1;
    const requestId = latestRequestRef.current;
    workerRef.current?.postMessage({ type: "detect", requestId, settings });
  }, []);

  return { analysis, ranges, detect };
};

export type { Analysis, Ranges };
export default useAnalysis;
