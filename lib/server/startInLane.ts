import type { JobQueue, JobStatus, QueuedJob } from "./createJobQueue";

import backgroundQueue from "./backgroundQueue";
import jobQueue from "./jobQueue";

const isUnderway = (status: JobStatus | null): status is JobStatus => {
  return status?.state === "queued" || status?.state === "running";
};

// Starts a job in one lane, or joins it in whichever lane already has it,
// so the same file is never made twice at once.
const startInLane = (lane: JobQueue, job: QueuedJob): JobStatus => {
  const statuses = [jobQueue, backgroundQueue].map((queue) => {
    return queue.status(job.id);
  });
  return statuses.find(isUnderway) ?? lane.start(job);
};

export default startInLane;
