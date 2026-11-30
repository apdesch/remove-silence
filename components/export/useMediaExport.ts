import { useRef, useState } from "react";
import { z } from "zod";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { MediaFormat } from "@/lib/export/chooseEncoding";
import type { SequenceMode } from "@/lib/timeline/buildSequence";

type ExportRequest = Readonly<{
  format: MediaFormat;
  label: string;
  mode: SequenceMode;
  kept: readonly FrameRange[];
}>;
type ExportState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "running"; label: string; progress: number }>
  | Readonly<{ status: "failed"; request: ExportRequest }>;
type JobStatus = Readonly<{ state: string; progress: number }>;
type Started = Readonly<{ exportId: string }>;

const jobStatusSchema: z.ZodType<JobStatus> = z.object({
  state: z.string(),
  progress: z.number(),
});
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
    }),
  });
  const parsed = startedSchema.safeParse(await response.json());
  return parsed.success ? parsed.data.exportId : null;
};

// The last whole line of the progress stream read so far.
const readLastStatus = (text: string) => {
  const lines = text.trim().split("\n");
  const parsed = jobStatusSchema.safeParse(JSON.parse(lines.at(-1) ?? "{}"));
  return parsed.success ? parsed.data : null;
};

type Follow = Readonly<{
  url: string;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}>;
type StreamReader = ReadableStreamDefaultReader<Uint8Array>;

const readChunks = async (
  reader: StreamReader,
  onStatus: (status: JobStatus) => void,
) => {
  const decoder = new TextDecoder();
  let chunk = await reader.read();
  while (!chunk.done) {
    const status = readLastStatus(decoder.decode(chunk.value));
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

// One export at a time from the menu; Cancel drops the progress stream,
// which cancels the export on the server.
const useMediaExport = (mediaId: string) => {
  const [state, setState] = useState<ExportState>(idle);
  const running = useRef<AbortController | null>(null);
  const start = (request: ExportRequest) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    const signal = controller.signal;
    void runExport({
 mediaId, request, signal, setState,
});
  };
  const cancel = () => running.current?.abort();
  const dismiss = () => setState(idle);
  return {
 state, start, cancel, dismiss,
};
};

export type { ExportState };
export default useMediaExport;
