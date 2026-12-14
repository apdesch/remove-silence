import { z } from "zod";

type JobState =
  | "none"
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "canceled";

type JobStatus = Readonly<{ state: JobState; progress: number }>;

// startUrl starts (or joins) the job by POST; its status is at
// startUrl/status unless statusUrl says otherwise.
type Follow = Readonly<{
  startUrl: string;
  statusUrl?: string;
  signal: AbortSignal;
  onStatus: (status: JobStatus) => void;
}>;

const jobStatusSchema: z.ZodType<JobStatus> = z.object({
  state: z.enum(["none", "queued", "running", "done", "failed", "canceled"]),
  progress: z.number().min(0).max(1),
});

const pollMilliseconds = 250;
const failed: JobStatus = { state: "failed", progress: 0 };

const isFinished = (status: JobStatus) => {
  return status.state !== "queued" && status.state !== "running";
};

const readStatus = async (response: Response) => {
  if (!response.ok) return failed;
  const parsed = jobStatusSchema.safeParse(await response.json());
  return parsed.success ? parsed.data : failed;
};

const requestStatus = (url: string, init: RequestInit) => {
  return fetch(url, init).then(readStatus).catch(() => failed);
};

const wait = (milliseconds: number) => {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
};

// Starts a server job, then polls until it's done, failed or canceled, or
// nobody's waiting any more (the signal).
const followJob = async (follow: Follow) => {
  const { startUrl, signal, onStatus } = follow;
  const statusUrl = follow.statusUrl ?? `${startUrl}/status`;
  let status = await requestStatus(startUrl, { method: "POST", signal });
  while (!signal.aborted) {
    onStatus(status);
    if (isFinished(status)) return;
    await wait(pollMilliseconds);
    status = await requestStatus(statusUrl, { signal });
  }
};

export type { JobStatus };
export default followJob;
