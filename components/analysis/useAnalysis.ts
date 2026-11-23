import { useEffect, useState } from "react";
import type { AnalysisReply } from "@/lib/analysis/handleAnalysisRequest";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

type Analysis =
  | { status: "loading" }
  | { status: "ready"; peaks: readonly PeakLevel[] }
  | { status: "failed" };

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
  const request = { type: "load", samples, sampleRate } as const;
  worker.postMessage(request, [samples.buffer]);
};

const startWorker = () => {
  const url = new URL("../../workers/analysis.worker.ts", import.meta.url);
  return new Worker(url, { type: "module" });
};

const useAnalysis = (mediaId: string) => {
  const [analysis, setAnalysis] = useState<Analysis>({ status: "loading" });

  useEffect(() => {
    const worker = startWorker();
    const fail = () => setAnalysis({ status: "failed" });
    worker.addEventListener("message", (event: MessageEvent<AnalysisReply>) => {
      if (event.data.type !== "loaded") return;
      setAnalysis({ status: "ready", peaks: event.data.peaks });
    });
    worker.addEventListener("error", fail);
    loadIntoWorker(mediaId, worker).catch(fail);
    return () => worker.terminate();
  }, [mediaId]);

  return analysis;
};

export default useAnalysis;
