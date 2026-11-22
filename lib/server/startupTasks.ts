import { checkFfmpeg } from "./checkFfmpeg";
import sweepStaleMedia from "./sweepStaleMedia";

const warnIfFfmpegMissing = async () => {
  const status = await checkFfmpeg();
  if (status.isReady) return;
  console.warn(
    "ffmpeg or ffprobe wasn't found on PATH. " +
      "Install ffmpeg and restart the app."
  );
};

const runStartupTasks = async () => {
  await sweepStaleMedia();

  await warnIfFfmpegMissing();
};

export default runStartupTasks;
