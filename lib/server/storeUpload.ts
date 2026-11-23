import { stat } from "node:fs/promises";
import type { ReadableStream } from "node:stream/web";
import type { ProbeResult } from "@/lib/media/parseProbeOutput";
import sanitizeFileName from "@/lib/media/sanitizeFileName";
import decodePlaybackAudio from "./decodePlaybackAudio";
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

const decodeAudio = async (saved: SavedSource) => {
  const paths = getMediaPaths(saved.id);
  if (!paths) return { ok: false } as const;
  return decodePlaybackAudio(saved.source, paths.playbackAudio);
};

// Audio-only files get a WAV decoded by ffmpeg, and its exact length
// replaces the container's estimate, which counts MP3 padding as audio.
const preparePlayback = async (saved: SavedSource, info: MediaInfo) => {
  if (info.video !== null) return { ok: true, info } as const;
  const decoded = await decodeAudio(saved);
  if (!decoded.ok) return fail("unreadable");
  const durationSeconds = decoded.durationSeconds;
  return { ok: true, info: { ...info, durationSeconds } } as const;
};

const discardSaved = async <Failure>(id: string, failure: Failure) => {
  await removeMedia(id);
  return failure;
};

const inspectSource = async (saved: SavedSource) => {
  const probe = await probeMedia(saved.source);
  if (!probe.ok) return discardSaved(saved.id, probe);

  const prepared = await preparePlayback(saved, probe.info);
  if (!prepared.ok) return discardSaved(saved.id, prepared);

  return prepared;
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

  const inspected = await inspectSource(saved);
  if (!inspected.ok) return fail(inspected.error);

  return recordMedia(request, saved, inspected.info);
};

export type { UploadError };
export default storeUpload;
