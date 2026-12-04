import type { JobQueue } from "./createJobQueue";

import createJobQueue from "./createJobQueue";

const queueKey = Symbol.for("remove-silence.jobQueue");

const isJobQueue = (value: unknown): value is JobQueue => {
  return typeof value === "object" && value !== null && "start" in value;
};

// Next may load this module more than once (per route bundle, and again on
// each dev reload), but one-encode-at-a-time needs a single queue, so it
// lives on globalThis.
const readQueue = () => {
  const existing: unknown = Reflect.get(globalThis, queueKey);
  if (isJobQueue(existing)) return existing;
  const queue = createJobQueue();
  Reflect.set(globalThis, queueKey, queue);
  return queue;
};

const jobQueue = readQueue();

export default jobQueue;
