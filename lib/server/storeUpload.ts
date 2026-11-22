import { stat } from "node:fs/promises";
import type { ReadableStream } from "node:stream/web";
import sanitizeFileName from "@/lib/media/sanitizeFileName";
import probeMedia from "./probeMedia";
import {
  createMediaId,
  getMediaPaths,
  removeMedia,
  saveStream,
  writeMetadata
} from "./storage";
import readUploadLimit from "./uploadLimit";

type UploadError =
  | "too-large"
  | "empty"
  | "write-failed"
  | "unreadable"
  | "no-audio"
  | "invalid-duration";

const fail = (error: UploadError) => {
  return {
    ok: false,
    error
  } as const;
};

const storeUpload = async (request: Request) => {
  const maxBytes = readUploadLimit();
  const declaredBytes = Number(request.headers.get("content-length"));
  if (declaredBytes > maxBytes) return fail("too-large");
  if (!request.body) return fail("empty");
  const body = request.body as unknown as ReadableStream<Uint8Array>;
  const fileName = sanitizeFileName(request.headers.get("x-file-name"));
  const id = await createMediaId();
  const paths = getMediaPaths(id);
  if (!paths) return fail("write-failed");
  const saved = await saveStream(body, paths.source, maxBytes);
  if (saved !== "saved") {
    await removeMedia(id);
    return fail(saved);
  }
  const probe = await probeMedia(paths.source);
  if (!probe.ok) {
    await removeMedia(id);
    return fail(probe.error);
  }
  const { size } = await stat(paths.source);
  const media = {
    id,
    fileName,
    sizeBytes: size,
    info: probe.info
  };
  await writeMetadata(id, media);
  return {
    ok: true,
    media
  } as const;
};

export type { UploadError };
export default storeUpload;
