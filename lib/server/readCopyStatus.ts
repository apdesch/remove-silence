import type { CopyStatus } from "./createCopyQueue";
import playbackCopies from "./playbackCopies";
import readFileSize from "./readFileSize";

const notStarted: CopyStatus = { state: "none", progress: 0 };
const finished: CopyStatus = { state: "done", progress: 1 };

// A copy on disk is done even when this server didn't make it (after a
// restart), so the file is checked before the queue.
const readCopyStatus = async (id: string, copyPath: string) => {
  const sizeBytes = await readFileSize(copyPath);
  if (sizeBytes !== null) return finished;
  return playbackCopies.status(id) ?? notStarted;
};

export default readCopyStatus;
