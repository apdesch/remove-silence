import { availableParallelism } from "node:os";

import type { ProcessLimit } from "./createProcessLimit";

import createProcessLimit from "./createProcessLimit";

const limitKey = Symbol.for("remove-silence.processLimit");

// Each ffmpeg or ffprobe can use a core or more; half the cores leaves the
// computer usable while many uploads are read at once.
const maxProcesses = Math.max(2, Math.floor(availableParallelism() / 2));

const isProcessLimit = (value: unknown): value is ProcessLimit => {
  return typeof value === "object" && value !== null && "acquire" in value;
};

// One limit for the whole server, though Next may load this module more
// than once (per route bundle, and on each dev reload).
const readLimit = () => {
  const existing: unknown = Reflect.get(globalThis, limitKey);
  if (isProcessLimit(existing)) return existing;
  const limit = createProcessLimit(maxProcesses);
  Reflect.set(globalThis, limitKey, limit);
  return limit;
};

const processLimit = readLimit();

export default processLimit;
