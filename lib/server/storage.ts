import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";

type SaveResult = "saved" | "too-large" | "empty" | "write-failed";

const MEDIA_ROOT = join(tmpdir(), "remove-silence");
const mediaIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const TOO_LARGE = "too-large";

const isMediaId = (value: string) => mediaIdPattern.test(value);

const getMediaPaths = (id: string) => {
  if (!isMediaId(id)) return null;
  const directory = join(MEDIA_ROOT, id);
  return {
    directory,
    source: join(directory, "source"),
    metadata: join(directory, "metadata.json")
  };
};

const createMediaId = async () => {
  const id = randomUUID();
  await mkdir(join(MEDIA_ROOT, id), {
    recursive: true,
    mode: 0o700
  });
  return id;
};

const removeMedia = async (id: string) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await rm(paths.directory, {
    recursive: true,
    force: true
  });
};

const limitSize = (maxBytes: number) => {
  // eslint-disable-next-line functional/no-let -- running byte count for the stream
  let receivedBytes = 0;
  return new Transform({
    transform: (chunk: Buffer, _encoding, callback) => {
      receivedBytes += chunk.length;
      if (receivedBytes > maxBytes) return callback(new Error(TOO_LARGE));
      return callback(null, chunk);
    },
    flush: (callback) => {
      callback(receivedBytes === 0 ? new Error("empty") : null);
    }
  });
};

const openNewFile = (destination: string) => {
  return createWriteStream(destination, {
    flags: "wx",
    mode: 0o600
  });
};

const toSaveFailure = (error: unknown): SaveResult => {
  const message = error instanceof Error ? error.message : "";
  if (message === TOO_LARGE) return "too-large";
  if (message === "empty") return "empty";
  return "write-failed";
};

const saveStream = async (
  stream: ReadableStream<Uint8Array>,
  destination: string,
  maxBytes: number
): Promise<SaveResult> => {
  try {
    const source = Readable.fromWeb(stream);
    await pipeline(source, limitSize(maxBytes), openNewFile(destination));
    return "saved";
  } catch (error) {
    return toSaveFailure(error);
  }
};

const writeMetadata = async (id: string, metadata: unknown) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await writeFile(paths.metadata, JSON.stringify(metadata), { mode: 0o600 });
};

export {
  MEDIA_ROOT,
  createMediaId,
  getMediaPaths,
  isMediaId,
  removeMedia,
  saveStream,
  writeMetadata
};
