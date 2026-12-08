import { createWriteStream } from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import type { ReadableStream } from "node:stream/web";

import isDiskFull from "./isDiskFull";

type SaveResult =
  | "saved"
  | "too-large"
  | "empty"
  | "write-failed"
  | "disk-full";

const tooLarge = "too-large";

const limitSize = (maxBytes: number) => {
  let receivedBytes = 0;
  return new Transform({
    transform: (chunk: Buffer, _encoding, callback) => {
      receivedBytes += chunk.length;
      if (receivedBytes > maxBytes) return callback(new Error(tooLarge));
      return callback(null, chunk);
    },
    flush: (callback) => {
      callback(receivedBytes === 0 ? new Error("empty") : null);
    },
  });
};

const openNewFile = (destination: string) => {
  return createWriteStream(destination, { flags: "wx", mode: 0o600 });
};

const toSaveFailure = (error: unknown): SaveResult => {
  const message = error instanceof Error ? error.message : "";
  if (message === tooLarge) return "too-large";
  if (message === "empty") return "empty";
  if (isDiskFull(error)) return "disk-full";
  return "write-failed";
};

const saveStream = async (
  stream: ReadableStream<Uint8Array>,
  destination: string,
  maxBytes: number,
): Promise<SaveResult> => {
  try {
    const source = Readable.fromWeb(stream);
    await pipeline(source, limitSize(maxBytes), openNewFile(destination));
    return "saved";
  } catch (error) {
    return toSaveFailure(error);
  }
};

export default saveStream;
