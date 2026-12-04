import type { JobStatus } from "./createJobQueue";

import jobQueue from "./jobQueue";

type Ticker = Readonly<{ start: (tick: () => void) => void; stop: () => void }>;
type Stream = ReadableStreamDefaultController<Uint8Array>;

const intervalMilliseconds = 250;
const encoder = new TextEncoder();

const isActive = (status: JobStatus | null) => {
  return status?.state === "queued" || status?.state === "running";
};

const createTicker = (): Ticker => {
  let timer: NodeJS.Timeout | undefined;
  return {
    start: (tick) => {
      timer = setInterval(tick, intervalMilliseconds);
    },
    stop: () => clearInterval(timer),
  };
};

// Sends one line; false once the job has ended and the stream is closed.
const sendStatus = (stream: Stream, jobId: string) => {
  const status = jobQueue.status(jobId);
  stream.enqueue(encoder.encode(`${JSON.stringify(status)}\n`));
  if (isActive(status)) return true;
  stream.close();
  return false;
};

// One JSON line of { state, progress } every quarter second until the job
// ends. If the page goes away (tab closed, reload) while the job is still
// queued or running, the job is canceled, which kills ffmpeg (PLAN §6).
const streamJobProgress = (jobId: string, signal: AbortSignal) => {
  const ticker = createTicker();
  const stop = () => {
    ticker.stop();
    if (isActive(jobQueue.status(jobId))) jobQueue.cancel(jobId);
  };
  return new ReadableStream<Uint8Array>({
    start: (stream) => {
      signal.addEventListener("abort", stop, { once: true });
      if (!sendStatus(stream, jobId)) return;
      ticker.start(() => {
        if (!sendStatus(stream, jobId)) ticker.stop();
      });
    },
    cancel: stop,
  });
};

export default streamJobProgress;
