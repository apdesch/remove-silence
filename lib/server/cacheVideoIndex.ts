import { randomUUID } from "node:crypto";
import { rename, writeFile } from "node:fs/promises";

import encodeVideoIndex from "@/lib/media/videoIndex/encodeVideoIndex";

import readVideoIndex from "./readVideoIndex";

// Built on first use, not at upload, so uploads stay fast. Written to its
// own partial file and renamed into place, so racing requests can't leave
// a half-written index.
const cacheVideoIndex = async (sourcePath: string, outputPath: string) => {
  const index = await readVideoIndex(sourcePath);
  if (!index) return false;

  const workingPath = `${outputPath}.${randomUUID()}.partial`;
  await writeFile(workingPath, encodeVideoIndex(index), { mode: 0o600 });
  await rename(workingPath, outputPath);
  return true;
};

export default cacheVideoIndex;
