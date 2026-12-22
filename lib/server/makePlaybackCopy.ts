import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import encodePlaybackCopy from "./encodePlaybackCopy";
import readShownFrames from "./readShownFrames";

type CopyJob = Readonly<{
  sourcePath: string;
  outputPath: string;
  audio: AudioRepair;
  isBackground: boolean;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
}>;

// Hardware first where ffmpeg has it; one that's missing or has no device
// fails in a moment, and the software encoder always works.
const listEncoders = () => {
  const hardware = process.platform === "darwin"
    ? "h264_videotoolbox"
    : "h264_nvenc";
  return [hardware, "libx264"];
};

const encodeWithFallback = async (
  job: CopyJob,
  workingPath: string,
  totalFrames: number,
) => {
  const onFrame = (frame: number) => {
    job.onProgress(Math.min(frame / totalFrames, 1));
  };
  for (const encoder of listEncoders()) {
    if (job.signal.aborted) return false;
    const encode = {
      ...job,
      outputPath: workingPath,
      encoder,
      onFrame,
    };
    if (await encodePlaybackCopy(encode)) return true;
  }
  return false;
};

const hasFrames = async (path: string, totalFrames: number) => {
  return (await readShownFrames(path))?.count === totalFrames;
};

const discard = async (workingPath: string) => {
  await rm(workingPath, { force: true });
  return false;
};

const keep = async (workingPath: string, outputPath: string) => {
  await rename(workingPath, outputPath);
  return true;
};

// Frame-exact or nothing (PLAN §5): a copy whose frame count differs from
// the original's is thrown away rather than played out of step.
const makePlaybackCopy = async (job: CopyJob) => {
  const workingPath = `${job.outputPath}.${randomUUID()}.partial`;

  const totalFrames = (await readShownFrames(job.sourcePath))?.count;
  if (totalFrames === undefined) return false;

  const isEncoded = await encodeWithFallback(job, workingPath, totalFrames);
  if (!isEncoded) return discard(workingPath);

  const isFrameExact = await hasFrames(workingPath, totalFrames);
  if (!isFrameExact) return discard(workingPath);

  return keep(workingPath, job.outputPath);
};

export default makePlaybackCopy;
