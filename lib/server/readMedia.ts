import { readFile } from "node:fs/promises";
import { z } from "zod";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import getMediaPaths from "./getMediaPaths";

type MediaRecord = Readonly<{
  id: string;
  fileName: string;
  sizeBytes: number;
  info: Readonly<{
    formatName: string;
    durationSeconds: number;
    audio: AudioRepair;
    video: object | null;
  }>;
}>;

const mediaRecordSchema: z.ZodType<MediaRecord> = z.object({
  id: z.string(),
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  info: z.looseObject({
    formatName: z.string(),
    durationSeconds: z.number(),
    audio: z.looseObject({
      offsetSamples: z.number().int(),
      hasInvalidSamples: z.boolean().catch(false),
    }),
    video: z.looseObject({}).nullable(),
  }),
});

const readText = async (path: string) => {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

// A missing file is an unknown id; one that's there but can't be read is
// worth a line in the terminal (its contents never are).
const readMedia = async (id: string) => {
  const paths = getMediaPaths(id);
  if (!paths) return null;
  const text = await readText(paths.metadata);
  if (text === null) return null;
  const parsed = mediaRecordSchema.safeParse(parseJson(text));
  if (parsed.success) return { record: parsed.data, paths };
  console.warn(`Media ${id}: its stored details can't be read`);
  return null;
};

export type { MediaRecord };
export default readMedia;
