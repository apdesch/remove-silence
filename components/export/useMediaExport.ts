import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { MediaFormat } from "@/lib/export/chooseEncoding";
import type { JobStatus } from "@/lib/export/readStatusLines";
import type { SequenceMode } from "@/lib/timeline/buildSequence";

import readStatusLines from "@/lib/export/readStatusLines";

type ExportRequest = Readonly<{
  format: MediaFormat;
  label: string;
  mode: SequenceMode;
  kept: readonly FrameRange[];
  fades: boolean;
}>;

type ExportState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "running"; label: string; progress: number }>
  | Readonly<{ status: "failed"; request: ExportRequest }>;

type Started = Readonly<{ exportId: string }>;

const startedSchema: z.ZodType<Started> = z.object({ exportId: z.string() });
const idle: ExportState = { status: "idle" };

const startExport = async (url: string, request: ExportRequest) => {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      format: request.format,
      mode: request.mode,
      kept: request.kept,
      fades: request.fades,
    }),
  });
  const parsed = startedSchema.safeParse(await response.json());
  return parsed.success ? parsed.data.exportId : null;
};

type Follow = Readonly<{
  url: string;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}>;

type StreamReader = ReadableStreamDefaultReader<Uint8Array>;

// Each read returns the newest whole status line, carrying a cut-off line
// (or a character split across reads) over to the next.
const createStatusReader = () => {
  const decoder = new TextDecoder();
  let rest = "";
  return (bytes: Uint8Array) => {
    const text = rest + decoder.decode(bytes, { stream: true });
    const lines = readStatusLines(text);
    rest = lines.rest;
    return lines.last;
  };
};

const readChunks = async (
  reader: StreamReader,
  onStatus: (status: JobStatus) => void,
) => {
  const readStatus = createStatusReader();
  let chunk = await reader.read();
  while (!chunk.done) {
    const status = readStatus(chunk.value);
    if (status) onStatus(status);
    chunk = await reader.read();
  }
};

// Reads the export's progress stream until it ends; the open request is
// what keeps the export alive (closing the page cancels it).
const followProgress = async ({ url, signal, onProgress }: Follow) => {
  const response = await fetch(url, { signal });
  const reader = response.body?.getReader();
  if (!reader) return null;
  let last: JobStatus | null = null;
  await readChunks(reader, (status) => {
    last = status;
    onProgress(status.progress);
  });
  return last;
};

// The browser saves it under its download name (Content-Disposition).
const download = (url: string) => {
  const link = document.createElement("a");
  link.href = url;
  link.click();
};

type ExportRun = Readonly<{
  mediaId: string;
  request: ExportRequest;
  signal: AbortSignal;
  setState: (state: ExportState) => void;
}>;

const exportsUrl = (mediaId: string) => `/api/media/${mediaId}/exports`;

const watchExport = (run: ExportRun, exportId: string) => {
  const { label } = run.request;
  const onProgress = (progress: number) => {
    run.setState({ status: "running", label, progress });
  };
  const url = `${exportsUrl(run.mediaId)}/${exportId}/progress`;
  return followProgress({ url, signal: run.signal, onProgress })
    .catch(() => null);
};

const finish = (run: ExportRun, exportId: string, last: JobStatus | null) => {
  const failed: ExportState = { status: "failed", request: run.request };
  if (run.signal.aborted) return run.setState(idle);
  if (last?.state !== "done") return run.setState(failed);
  download(`${exportsUrl(run.mediaId)}/${exportId}`);
  run.setState(idle);
};

const runExport = async (run: ExportRun) => {
  const { request } = run;
  run.setState({ status: "running", label: request.label, progress: 0 });
  const exportId = await startExport(exportsUrl(run.mediaId), request)
    .catch(() => null);
  if (!exportId) return run.setState({ status: "failed", request });
  const last = await watchExport(run, exportId);
  finish(run, exportId, last);
};

// The running export's abort switch. Closing or switching the file aborts
// it too, so an old file's export never runs on or downloads.
const useExportSignal = (mediaId: string) => {
  const running = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => running.current?.abort();
  }, [mediaId]);
  const next = () => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    return controller.signal;
  };
  return { next, abort: () => running.current?.abort() };
};

// One export at a time from the menu; Cancel drops the progress stream,
// which cancels the export on the server.
const useMediaExport = (mediaId: string) => {
  const [state, setState] = useState<ExportState>(idle);
  const exportSignal = useExportSignal(mediaId);
  const start = (request: ExportRequest) => {
    const signal = exportSignal.next();
    void runExport({
      mediaId,
      request,
      signal,
      setState,
    });
  };
  const dismiss = () => setState(idle);
  return {
    state,
    start,
    cancel: exportSignal.abort,
    dismiss,
  };
};

export type { ExportState };
export default useMediaExport;
