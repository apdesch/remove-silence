import { readFile } from "node:fs/promises";
import { z } from "zod";
import getMediaPaths from "./getMediaPaths";

type MediaRecord = Readonly<{
  id: string;
  fileName: string;
  sizeBytes: number;
  info: Readonly<{ formatName: string; video: object | null }>;
}>;

// The parts of metadata.json the server reads back; the rest is kept as is.
const mediaRecordSchema: z.ZodType<MediaRecord> = z.object({
  id: z.string(),
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  info: z.looseObject({
    formatName: z.string(),
    video: z.looseObject({}).nullable(),
  }),
});

const readJsonFile = async (path: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
};

const readMedia = async (id: string) => {
  const paths = getMediaPaths(id);
  if (!paths) return null;
  const json = await readJsonFile(paths.metadata);
  const parsed = mediaRecordSchema.safeParse(json);
  if (!parsed.success) return null;
  return { record: parsed.data, paths };
};

export type { MediaRecord };
export default readMedia;
