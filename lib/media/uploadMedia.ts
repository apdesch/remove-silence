import { z } from "zod";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import getErrorMessage from "@/lib/errors/getErrorMessage";

type UploadedVideo = Readonly<{
  frameRate: FrameRate;
  nominalFrameRate: FrameRate;
  isVariableFrameRate: boolean;
  codec: string;
  profile: string | null;
  codecTag: string | null;
  level: number | null;
  bitDepth: number;
  width: number;
  height: number;
}>;

type UploadedAudio = Readonly<{
  channels: number;
  sampleRate: number;
  trackCount: number;
  trackName: string | null;
  // False when players pick another track over the first, which plays
  // from a copy.
  isDefaultTrack: boolean;
  // Samples the audio starts after the first frame (before, if negative).
  offsetSamples: number;
}>;

type UploadedMedia = Readonly<{
  id: string;
  fileName: string;
  info: Readonly<{
    durationSeconds: number;
    // False for a browser's recording, which plays from a copy.
    storesLength: boolean;
    audio: UploadedAudio;
    video: UploadedVideo | null;
    startTimecode: Readonly<{ text: string; dropFrame: boolean }> | null;
    // A Broadcast Wave start, in samples since midnight.
    timeReference: number | null;
  }>;
}>;

type UploadResult =
  | Readonly<{ status: "stored"; media: UploadedMedia }>
  | Readonly<{ status: "failed"; message: string; isNoAudio: boolean }>
  | Readonly<{ status: "canceled" }>;

type Settle = (result: UploadResult) => void;

const frameRateSchema = z.object({
  numerator: z.number(),
  denominator: z.number(),
});

const uploadedMediaSchema: z.ZodType<UploadedMedia> = z.object({
  id: z.string(),
  fileName: z.string(),
  info: z.object({
    durationSeconds: z.number(),
    storesLength: z.boolean().catch(true),
    audio: z.object({
      channels: z.number(),
      sampleRate: z.number().positive().catch(48_000),
      trackCount: z.number(),
      trackName: z.string().nullable(),
      isDefaultTrack: z.boolean().catch(true),
      offsetSamples: z.number().catch(0),
    }),
    timeReference: z.number().nullable().catch(null),
    video: z
      .object({
        frameRate: frameRateSchema,
        nominalFrameRate: frameRateSchema,
        isVariableFrameRate: z.boolean(),
        codec: z.string(),
        profile: z.string().nullable(),
        codecTag: z.string().nullable(),
        level: z.number().nullable(),
        bitDepth: z.number(),
        width: z.number(),
        height: z.number(),
      })
      .nullable(),
    startTimecode: z
      .object({ text: z.string(), dropFrame: z.boolean() })
      .nullable(),
  }),
});

const errorBodySchema = z.object({ error: z.string() });
const canceled: UploadResult = { status: "canceled" };

const readResult = (request: XMLHttpRequest): UploadResult => {
  const body: unknown = request.response;
  const media = uploadedMediaSchema.safeParse(body);
  const isStored = request.status === 201 && media.success;
  if (isStored) return { status: "stored", media: media.data };
  const error = errorBodySchema.safeParse(body).data?.error;
  return {
    status: "failed",
    message: getErrorMessage(error),
    isNoAudio: error === "no-audio",
  };
};

const openRequest = (file: File) => {
  const request = new XMLHttpRequest();
  request.open("POST", "/api/media");
  request.responseType = "json";
  request.setRequestHeader("x-file-name", encodeURIComponent(file.name));
  return request;
};

// Every way a request can end settles the promise, so it never hangs.
// There's no timeout: a big upload to this computer is slow, not stuck.
const settleOnEnd = (request: XMLHttpRequest, settle: Settle) => {
  request.addEventListener("load", () => settle(readResult(request)));
  request.addEventListener("error", () => {
    settle({
      status: "failed",
      message: getErrorMessage("offline"),
      isNoAudio: false,
    });
  });
  request.addEventListener("abort", () => settle(canceled));
};

const abortOnSignal = (request: XMLHttpRequest, signal?: AbortSignal) => {
  const abort = () => request.abort();
  signal?.addEventListener("abort", abort, { once: true });
  request.addEventListener("loadend", () => {
    signal?.removeEventListener("abort", abort);
  });
};

const uploadMedia = (
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
) => {
  if (signal?.aborted) return Promise.resolve(canceled);
  return new Promise<UploadResult>((resolve) => {
    const request = openRequest(file);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    settleOnEnd(request, resolve);
    abortOnSignal(request, signal);
    request.send(file);
  });
};

export type { UploadedAudio, UploadedMedia, UploadedVideo, UploadResult };
export default uploadMedia;
