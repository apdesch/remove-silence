import type { JobQueue } from "./createJobQueue";

import createJobQueue from "./createJobQueue";

const isJobQueue = (value: unknown): value is JobQueue => {
  return typeof value === "object" && value !== null && "start" in value;
};

// Next may load a module more than once (per route bundle, and again on
// each dev reload), but one-encode-at-a-time needs a single queue per
// lane, so each lives on globalThis under its own key.
const readSharedQueue = (key: symbol) => {
  const existing: unknown = Reflect.get(globalThis, key);
  if (isJobQueue(existing)) return existing;
  const queue = createJobQueue();
  Reflect.set(globalThis, key, queue);
  return queue;
};

export default readSharedQueue;
