import type { JobStatus } from "./createJobQueue";

import copyJobId from "./copyJobId";
import jobQueue from "./jobQueue";
import readFileSize from "./readFileSize";

const notStarted: JobStatus = { state: "none", progress: 0 };
const finished: JobStatus = { state: "done", progress: 1 };

// A copy on disk is done even when this server didn't make it (after a
// restart), so the file is checked before the queue.
const readCopyStatus = async (id: string, copyPath: string) => {
  const sizeBytes = await readFileSize(copyPath);
  if (sizeBytes !== null) return finished;
  return jobQueue.status(copyJobId(id)) ?? notStarted;
};

export default readCopyStatus;
