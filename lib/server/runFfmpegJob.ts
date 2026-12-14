import { spawn } from "node:child_process";
import { setPriority } from "node:os";

import logToolFailure from "./logToolFailure";

type FfmpegJob = Readonly<{
  job: string;
  args: readonly string[];
  signal: AbortSignal;
  onProgress: (text: string) => void;
  isLowPriority?: boolean;
}>;

// Enough for ffmpeg's closing lines without holding a long run's output.
const keptErrorBytes = 16 * 1024;

// 19 is the lowest; 10 still finishes a long copy while others work.
const backgroundPriority = 10;

const keepTail = (kept: string, chunk: string) => {
  return (kept + chunk).slice(-keptErrorBytes);
};

// Leaves the CPU to everything else first. Some systems don't allow it,
// and the job still runs.
const lowerPriority = (pid: number | undefined) => {
  if (pid === undefined) return;
  try {
    setPriority(pid, backgroundPriority);
  } catch {
    // Runs at normal priority instead.
  }
};

// Runs ffmpeg, passing each chunk of its -progress output on. True when it
// finished; false if it failed, couldn't start or was canceled through
// the signal, which kills the process. A failure that wasn't a cancel logs
// the end of ffmpeg's error output.
const runFfmpegJob = (ffmpeg: FfmpegJob) => {
  const { job, args, signal, onProgress } = ffmpeg;
  const child = spawn("ffmpeg", [...args], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    signal,
  });
  if (ffmpeg.isLowPriority) lowerPriority(child.pid);
  const errors = { text: "" };
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", onProgress);
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    errors.text = keepTail(errors.text, chunk);
  });
  return new Promise<boolean>((resolve) => {
    child.on("error", () => {
      if (!signal.aborted) logToolFailure(job, "couldn't start ffmpeg", "");
      resolve(false);
    });
    child.on("close", (code) => {
      const failed = code !== 0 && !signal.aborted;
      if (failed) logToolFailure(job, `exit code ${String(code)}`, errors.text);
      resolve(code === 0);
    });
  });
};

export default runFfmpegJob;
