type JobState =
  | "none"
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "canceled";

type JobStatus = Readonly<{ state: JobState; progress: number }>;

type JobControls = Readonly<{
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
}>;

// True when the job made its file; false when it failed or was canceled.
type QueuedJob = Readonly<{
  id: string;
  run: (controls: JobControls) => Promise<boolean>;
}>;

type JobQueue = Readonly<{
  start: (job: QueuedJob) => JobStatus;
  status: (id: string) => JobStatus | null;
  cancel: (id: string) => void;
  removeAll: (prefix: string) => void;
}>;

type Entry = Readonly<{
  state: JobState;
  progress: number;
  controller: AbortController;
}>;

type Entries = Readonly<{
  get: (id: string) => Entry | undefined;
  put: (id: string, entry: Entry) => void;
  replace: (id: string, makeNext: (entry: Entry) => Entry) => void;
  remove: (id: string) => void;
  ids: () => readonly string[];
}>;

type Chain = Readonly<{ add: (task: () => Promise<void>) => void }>;
type QueueParts = Readonly<{ entries: Entries }>;

const isActive = (entry?: Entry): entry is Entry => {
  return entry?.state === "queued" || entry?.state === "running";
};

const toStatus = (entry: Entry): JobStatus => {
  return { state: entry.state, progress: entry.progress };
};

const createEntries = (): Entries => {
  const entries = new Map<string, Entry>();
  return {
    get: (id) => entries.get(id),
    put: (id, entry) => {
      entries.set(id, entry);
    },
    replace: (id, makeNext) => {
      const entry = entries.get(id);
      if (entry) entries.set(id, makeNext(entry));
    },
    remove: (id) => {
      entries.delete(id);
    },
    ids: () => [...entries.keys()],
  };
};

const createChain = (): Chain => {
  let tail = Promise.resolve();
  return {
    add: (task) => {
      tail = tail.then(task);
    },
  };
};

const finalState = (signal: AbortSignal, isMade: boolean): JobState => {
  if (isMade) return "done";
  return signal.aborted ? "canceled" : "failed";
};

// The controller comes from when the job was queued, so a job canceled
// and started again never runs twice.
const runEntry = async (
  parts: QueueParts,
  job: QueuedJob,
  controller: AbortController,
) => {
  const { signal } = controller;
  if (signal.aborted) return;
  const update = (makeNext: (entry: Entry) => Entry) => {
    parts.entries.replace(job.id, makeNext);
  };
  update((entry) => ({ ...entry, state: "running" }));
  const onProgress = (progress: number) => {
    update((entry) => ({ ...entry, progress }));
  };
  const isMade = await job.run({ signal, onProgress }).catch(() => false);
  update((entry) => ({ ...entry, state: finalState(signal, isMade) }));
};

const startJob = (parts: QueueParts, chain: Chain, job: QueuedJob) => {
  const existing = parts.entries.get(job.id);
  if (isActive(existing)) return toStatus(existing);
  const controller = new AbortController();
  const entry: Entry = { state: "queued", progress: 0, controller };
  parts.entries.put(job.id, entry);
  chain.add(() => runEntry(parts, job, controller));
  return toStatus(entry);
};

const cancelJob = (entries: Entries, id: string) => {
  const entry = entries.get(id);
  if (!isActive(entry)) return;
  entry.controller.abort();
  const isWaiting = entry.state === "queued";
  if (isWaiting) entries.put(id, { ...entry, state: "canceled" });
};

// Cancels and forgets every job whose id starts with prefix: an upload's
// jobs all start with its id, so deleting it stops its copy and exports
// and frees their entries.
const removeJobs = (entries: Entries, prefix: string) => {
  const ids = entries.ids().filter((id) => id.startsWith(prefix));
  for (const id of ids) {
    cancelJob(entries, id);
    entries.remove(id);
  }
};

// One ffmpeg job at a time, copies, scrub audio and exports alike (PLAN §5):
// each job waits for the one before it. A canceled job still waiting is
// skipped when its turn comes. Joining an id already under way returns
// that job instead of starting another.
const createJobQueue = (): JobQueue => {
  const parts = { entries: createEntries() };
  const chain = createChain();
  return {
    start: (job) => startJob(parts, chain, job),
    status: (id) => {
      const entry = parts.entries.get(id);
      return entry ? toStatus(entry) : null;
    },
    cancel: (id) => cancelJob(parts.entries, id),
    removeAll: (prefix) => removeJobs(parts.entries, prefix),
  };
};

export type { JobControls, JobQueue, JobStatus, QueuedJob };
export default createJobQueue;
