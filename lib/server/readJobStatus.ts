import type { JobStatus } from "./createJobQueue";

import backgroundQueue from "./backgroundQueue";
import jobQueue from "./jobQueue";
import readFileSize from "./readFileSize";

const notStarted: JobStatus = { state: "none", progress: 0 };
const finished: JobStatus = { state: "done", progress: 1 };

// A file on disk is done even when this server didn't make it (after a
// restart), so the file is checked before the queue.
const readJobStatus = async (jobId: string, outputPath: string) => {
  const sizeBytes = await readFileSize(outputPath);
  if (sizeBytes !== null) return finished;
  const queued = jobQueue.status(jobId) ?? backgroundQueue.status(jobId);
  return queued ?? notStarted;
};

export default readJobStatus;
