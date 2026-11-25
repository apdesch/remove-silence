import type { CopyJob } from "./makePlaybackCopy";

type CopyState =
  | "none"
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "cancelled";
type CopyStatus = Readonly<{ state: CopyState; progress: number }>;
type CopyRequest = Readonly<{
  id: string;
  sourcePath: string;
  outputPath: string;
}>;
type CopyRunner = (job: CopyJob) => Promise<boolean>;
type CopyQueue = Readonly<{
  start: (request: CopyRequest) => CopyStatus;
  status: (id: string) => CopyStatus | null;
  cancel: (id: string) => void;
}>;
type Entry = Readonly<{
  state: CopyState;
  progress: number;
  controller: AbortController;
}>;
type Entries = Readonly<{
  get: (id: string) => Entry | undefined;
  put: (id: string, entry: Entry) => void;
  replace: (id: string, makeNext: (entry: Entry) => Entry) => void;
}>;
type Chain = Readonly<{ add: (task: () => Promise<void>) => void }>;
type QueueParts = Readonly<{ entries: Entries; run: CopyRunner }>;

const isActive = (entry?: Entry): entry is Entry => {
  return entry?.state === "queued" || entry?.state === "running";
};

const toStatus = (entry: Entry): CopyStatus => {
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

const finalState = (signal: AbortSignal, isMade: boolean): CopyState => {
  if (isMade) return "done";
  return signal.aborted ? "cancelled" : "failed";
};

// The controller comes from when the copy was queued, so a copy cancelled
// and started again never runs twice.
const runEntry = async (
  parts: QueueParts,
  request: CopyRequest,
  controller: AbortController,
) => {
  const { signal } = controller;
  if (signal.aborted) return;
  const update = (makeNext: (entry: Entry) => Entry) => {
    parts.entries.replace(request.id, makeNext);
  };
  update((entry) => ({ ...entry, state: "running" }));
  const onProgress = (progress: number) => {
    update((entry) => ({ ...entry, progress }));
  };
  const job = { ...request, signal, onProgress };
  const isMade = await parts.run(job).catch(() => false);
  update((entry) => ({ ...entry, state: finalState(signal, isMade) }));
};

const startCopy = (parts: QueueParts, chain: Chain, request: CopyRequest) => {
  const existing = parts.entries.get(request.id);
  if (isActive(existing)) return toStatus(existing);
  const controller = new AbortController();
  const entry: Entry = { state: "queued", progress: 0, controller };
  parts.entries.put(request.id, entry);
  chain.add(() => runEntry(parts, request, controller));
  return toStatus(entry);
};

const cancelCopy = (entries: Entries, id: string) => {
  const entry = entries.get(id);
  if (!isActive(entry)) return;
  entry.controller.abort();
  const isWaiting = entry.state === "queued";
  if (isWaiting) entries.put(id, { ...entry, state: "cancelled" });
};

// One transcode at a time (PLAN §5): each new copy waits for the one
// before it. A cancelled copy still waiting is skipped when its turn comes.
const createCopyQueue = (run: CopyRunner): CopyQueue => {
  const parts = { entries: createEntries(), run };
  const chain = createChain();
  return {
    start: (request) => startCopy(parts, chain, request),
    status: (id) => {
      const entry = parts.entries.get(id);
      return entry ? toStatus(entry) : null;
    },
    cancel: (id) => cancelCopy(parts.entries, id),
  };
};

export type { CopyQueue, CopyStatus };
export default createCopyQueue;
