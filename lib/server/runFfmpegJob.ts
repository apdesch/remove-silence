import { spawn } from "node:child_process";

type FfmpegJob = Readonly<{
  args: readonly string[];
  signal: AbortSignal;
  onProgress: (text: string) => void;
}>;

// Runs ffmpeg, passing each chunk of its -progress output on. True when it
// finished; false if it failed, couldn't start or was cancelled through
// the signal, which kills the process.
const runFfmpegJob = ({ args, signal, onProgress }: FfmpegJob) => {
  const child = spawn("ffmpeg", [...args], {
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
    signal,
  });
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", onProgress);
  return new Promise<boolean>((resolve) => {
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
};

export default runFfmpegJob;
