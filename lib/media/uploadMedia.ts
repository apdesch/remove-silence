import { z } from "zod";
import getErrorMessage from "@/lib/errors/getErrorMessage";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type UploadedMedia = Readonly<{
  id: string;
  fileName: string;
  info: Readonly<{
    durationSeconds: number;
    audio: Readonly<{ channels: number }>;
    video: Readonly<{ frameRate: FrameRate }> | null;
    startTimecode: Readonly<{ text: string; dropFrame: boolean }> | null;
  }>;
}>;
type UploadResult =
  | { ok: true; media: UploadedMedia }
  | { ok: false; message: string };

const frameRateSchema = z.object({
  numerator: z.number(),
  denominator: z.number(),
});
const uploadedMediaSchema: z.ZodType<UploadedMedia> = z.object({
  id: z.string(),
  fileName: z.string(),
  info: z.object({
    durationSeconds: z.number(),
    audio: z.object({ channels: z.number() }),
    video: z.object({ frameRate: frameRateSchema }).nullable(),
    startTimecode: z
      .object({ text: z.string(), dropFrame: z.boolean() })
      .nullable(),
  }),
});
const errorBodySchema = z.object({ error: z.string() });

const readResult = (request: XMLHttpRequest): UploadResult => {
  const body: unknown = request.response;
  const media = uploadedMediaSchema.safeParse(body);
  const isStored = request.status === 201 && media.success;
  if (isStored) return { ok: true, media: media.data };
  const errorBody = errorBodySchema.safeParse(body);
  return { ok: false, message: getErrorMessage(errorBody.data?.error) };
};

const uploadMedia = (file: File, onProgress: (fraction: number) => void) => {
  return new Promise<UploadResult>((resolve) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/media");
    request.responseType = "json";
    request.setRequestHeader("x-file-name", encodeURIComponent(file.name));
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => resolve(readResult(request));
    request.onerror = () => {
      resolve({ ok: false, message: getErrorMessage("offline") });
    };
    request.send(file);
  });
};

export type { UploadedMedia, UploadResult };
export default uploadMedia;
