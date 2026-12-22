import { writeFile } from "node:fs/promises";

import encodeVideoIndex from "@/lib/media/videoIndex/encodeVideoIndex";

import cacheFile from "./cacheFile";
import readVideoIndex from "./readVideoIndex";

// Built on first use, not at upload, so uploads stay fast.
const cacheVideoIndex = async (sourcePath: string, outputPath: string) => {
  const index = await readVideoIndex(sourcePath);
  if (!index) return false;

  return cacheFile(outputPath, async (workingPath) => {
    await writeFile(workingPath, encodeVideoIndex(index), { mode: 0o600 });
    return true;
  });
};

export default cacheVideoIndex;
