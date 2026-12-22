import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";

import findKeyframeGap from "@/lib/media/videoIndex/findKeyframeGap";

import cacheFile from "./cacheFile";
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

const save = (path: string, gap: KeyframeGap) => {
  return cacheFile(path, async (workingPath) => {
    await writeFile(workingPath, JSON.stringify(gap), { mode: 0o600 });
    return true;
  });
};

// The longest stretch of video between keyframes, read once from the
// file's packets and kept beside it: null seconds when it can't be
// indexed, and null when the upload was deleted meanwhile.
const readKeyframeGap = async (
  sourcePath: string,
  outputPath: string,
): Promise<KeyframeGap | null> => {
  const saved = await readSaved(outputPath);
  if (saved) return saved;

  const index = await readVideoIndex(sourcePath);
  const gap = { seconds: index ? findKeyframeGap(index) : null };
  const isSaved = await save(outputPath, gap);
  return isSaved ? gap : null;
};

export default readKeyframeGap;
