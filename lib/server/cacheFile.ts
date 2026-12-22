import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";

type WriteFile = (workingPath: string) => Promise<boolean>;

const isMissingFolder = (error: unknown) => {
  if (typeof error !== "object" || error === null) return false;
  return "code" in error && error.code === "ENOENT";
};

// Keeps a small file beside the upload. It's written to its own partial
// file and renamed into place, so racing requests can't leave half of one.
// False when nothing was written, or the upload was deleted meanwhile.
const cacheFile = async (outputPath: string, write: WriteFile) => {
  const workingPath = `${outputPath}.${randomUUID()}.partial`;
  try {
    const isWritten = await write(workingPath);
    if (isWritten) await rename(workingPath, outputPath);
    return isWritten;
  } catch (error) {
    if (isMissingFolder(error)) return false;
    throw error;
  } finally {
    await rm(workingPath, { force: true });
  }
};

export default cacheFile;
