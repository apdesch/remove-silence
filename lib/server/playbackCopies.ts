import createCopyQueue, { type CopyQueue } from "./createCopyQueue";
import makePlaybackCopy from "./makePlaybackCopy";

const queueKey = Symbol.for("remove-silence.playbackCopies");

const isCopyQueue = (value: unknown): value is CopyQueue => {
  return typeof value === "object" && value !== null && "start" in value;
};

// Next may load this module more than once (per route bundle, and again on
// each dev reload), but the one-at-a-time rule needs a single queue, so it
// lives on globalThis.
const readQueue = () => {
  const existing: unknown = Reflect.get(globalThis, queueKey);
  if (isCopyQueue(existing)) return existing;
  const queue = createCopyQueue(makePlaybackCopy);
  Reflect.set(globalThis, queueKey, queue);
  return queue;
};

const playbackCopies = readQueue();

export default playbackCopies;
