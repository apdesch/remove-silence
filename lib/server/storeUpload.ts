import { stat, writeFile } from "node:fs/promises";

import type { ReadableStream } from "node:stream/web";
import type { MediaInfo } from "@/lib/media/parseProbeOutput";
import type { AudioRepair } from "@/lib/media/prepareAudioFilter";
import type { DecodeResult } from "./decodePlaybackAudio";

import sanitizeFileName from "@/lib/media/sanitizeFileName";

import createMediaId from "./createMediaId";
import decodePlaybackAudio from "./decodePlaybackAudio";
import getMediaPaths from "./getMediaPaths";
import probeMedia from "./probeMedia";
import readUploadLimit from "./readUploadLimit";
import removeMedia from "./removeMedia";
import saveStream from "./saveStream";

const writeMetadata = async (id: string, metadata: unknown) => {
  const paths = getMediaPaths(id);
  if (!paths) return;
  await writeFile(paths.metadata, JSON.stringify(metadata), { mode: 0o600 });
};

type UploadError =
  | "too-large"
  | "empty"
  | "write-failed"
  | "disk-full"
  | "unreadable"
  | "no-audio"
  | "invalid-duration"
  | "storage-unsafe"
  | "canceled";

type SavedSource = Readonly<{ id: string; source: string }>;
type UploadFailure = { ok: false; error: UploadError };
type Saved = { ok: true; id: string; source: string };
type Prepared = { ok: true; info: MediaInfo };

type StoredMedia = {
  id: string;
  fileName: string;
  sizeBytes: number;
  info: MediaInfo;
};

const fail = (error: UploadError): UploadFailure => {
  return { ok: false, error };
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

const saveSource = async (
  request: Request,
  maxBytes: number,
): Promise<Saved | UploadFailure> => {
  const folder = await reserveMediaFolder();
  if (!folder) return fail("storage-unsafe");

  // The request's DOM stream and Node's stream type describe the same object.
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const body = request.body as unknown as ReadableStream<Uint8Array>;
  const saved = await saveStream(body, folder.source, maxBytes);
  if (saved === "saved") return { ok: true, ...folder };

  await removeMedia(folder.id);
  return fail(saved);
};

const decodeAudio = async (
  saved: SavedSource,
  audio: AudioRepair,
): Promise<DecodeResult> => {
  const paths = getMediaPaths(saved.id);
  if (!paths) return { ok: false, reason: "unreadable" };
  return decodePlaybackAudio({
    sourcePath: saved.source,
    outputPath: paths.playbackAudio,
    audio,
  });
};

// Audio-only files get a WAV decoded by ffmpeg, and its exact length
// replaces the container's estimate, which counts MP3 padding as audio.
const preparePlayback = async (
  saved: SavedSource,
  info: MediaInfo,
): Promise<Prepared | UploadFailure> => {
  if (info.video !== null) return { ok: true, info };
  const decoded = await decodeAudio(saved, info.audio);
  if (!decoded.ok) return fail(decoded.reason);
  const durationSeconds = decoded.durationSeconds;
  return { ok: true, info: { ...info, durationSeconds } };
};

const discardSaved = async (id: string, failure: UploadFailure) => {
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
): Promise<{ ok: true; media: StoredMedia }> => {
  const { size } = await stat(saved.source);
  const media = {
    id: saved.id,
    fileName: sanitizeFileName(request.headers.get("x-file-name")),
    sizeBytes: size,
    info,
  };
  await writeMetadata(saved.id, media);
  return { ok: true, media };
};

const storeUpload = async (request: Request) => {
  const maxBytes = readUploadLimit();

  const rejected = checkRequest(request, maxBytes);
  if (rejected) return rejected;

  const saved = await saveSource(request, maxBytes);
  if (!saved.ok) return saved;

  const inspected = await inspectSource(saved);
  if (!inspected.ok) return fail(inspected.error);

  const stored = await recordMedia(request, saved, inspected.info);

  // A cancel after the last byte doesn't stop the upload, and the page
  // never learns this id to delete it (#265).
  const isCanceled = request.signal.aborted;
  if (isCanceled) return discardSaved(saved.id, fail("canceled"));

  return stored;
};

export type { UploadError };
export default storeUpload;
