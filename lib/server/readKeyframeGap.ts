import { randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { z } from "zod";

import findKeyframeGap from "@/lib/media/videoIndex/findKeyframeGap";

import readVideoIndex from "./readVideoIndex";

type KeyframeGap = Readonly<{ seconds: number | null }>;

const gapSchema: z.ZodType<KeyframeGap> = z.object({
  seconds: z.number().nonnegative().nullable(),
});

const readSaved = async (path: string) => {
  const text = await readFile(path, "utf8").catch(() => null);
  if (text === null) return null;
  try {
    const parsed = gapSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

// Written to its own partial file and renamed into place, so racing
// requests can't leave half a file.
const save = async (path: string, gap: KeyframeGap) => {
  const workingPath = `${path}.${randomUUID()}.partial`;
  await writeFile(workingPath, JSON.stringify(gap), { mode: 0o600 });
  await rename(workingPath, path);
};

// The longest stretch of video between keyframes, read once from the
// file's packets and kept beside it. Null when it can't be indexed.
const readKeyframeGap = async (
  sourcePath: string,
  outputPath: string,
): Promise<KeyframeGap> => {
  const saved = await readSaved(outputPath);
  if (saved) return saved;

  const index = await readVideoIndex(sourcePath);
  const gap = { seconds: index ? findKeyframeGap(index) : null };
  await save(outputPath, gap);
  return gap;
};

export default readKeyframeGap;
