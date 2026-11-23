import { stat } from "node:fs/promises";
import type { ReadableStream } from "node:stream/web";
import type { ProbeResult } from "@/lib/media/parseProbeOutput";
import sanitizeFileName from "@/lib/media/sanitizeFileName";
import probeMedia from "./probeMedia";
import createMediaId from "./createMediaId";
import getMediaPaths from "./getMediaPaths";
import removeMedia from "./removeMedia";
import saveStream from "./saveStream";
import writeMetadata from "./writeMetadata";
import readUploadLimit from "./readUploadLimit";

type UploadError =
  | "too-large"
  | "empty"
  | "write-failed"
  | "unreadable"
  | "no-audio"
  | "invalid-duration"
  | "storage-unsafe";
type SavedSource = Readonly<{ id: string; source: string }>;
type MediaInfo = Extract<ProbeResult, { ok: true }>["info"];

const fail = (error: UploadError) => {
  return { ok: false, error } as const;
};

const checkRequest = (request: Request, maxBytes: number) => {
  const declaredBytes = Number(request.headers.get("content-length"));
  if (declaredBytes > maxBytes) return fail("too-large");
  if (!request.body) return fail("empty");
  return null;
};

const reserveMediaFolder = async () => {
  const id = await createMediaId();
  if (!id) return null;
  return { id, source: getMediaPaths(id)?.source ?? "" };
};

const saveSource = async (request: Request, maxBytes: number) => {
  const folder = await reserveMediaFolder();
  if (!folder) return fail("storage-unsafe");

  const body = request.body as unknown as ReadableStream<Uint8Array>;
  const saved = await saveStream(body, folder.source, maxBytes);
  if (saved === "saved") return { ok: true, ...folder } as const;

  await removeMedia(folder.id);
  return fail(saved);
};

const inspectSource = async (id: string, source: string) => {
  const probe = await probeMedia(source);
  if (!probe.ok) await removeMedia(id);
  return probe;
};

const recordMedia = async (
  request: Request,
  saved: SavedSource,
  info: MediaInfo,
) => {
  const { size } = await stat(saved.source);
  const media = {
    id: saved.id,
    fileName: sanitizeFileName(request.headers.get("x-file-name")),
    sizeBytes: size,
    info,
  };
  await writeMetadata(saved.id, media);
  return { ok: true, media } as const;
};

const storeUpload = async (request: Request) => {
  const maxBytes = readUploadLimit();

  const rejected = checkRequest(request, maxBytes);
  if (rejected) return rejected;

  const saved = await saveSource(request, maxBytes);
  if (!saved.ok) return saved;

  const inspected = await inspectSource(saved.id, saved.source);
  if (!inspected.ok) return fail(inspected.error);

  return recordMedia(request, saved, inspected.info);
};

export type { UploadError };
export default storeUpload;
