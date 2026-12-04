import checkFfmpeg from "./checkFfmpeg";
import ensureMediaRoot from "./ensureMediaRoot";
import mediaRoot from "./mediaRoot";
import sweepStaleMedia from "./sweepStaleMedia";

const warnIfFfmpegMissing = async () => {
  const status = await checkFfmpeg();
  if (status.isReady) return;
  console.warn(
    "ffmpeg or ffprobe wasn't found on PATH. " +
      "Install ffmpeg and restart the app.",
  );
};

const warnIfMediaRootUnsafe = async () => {
  if (await ensureMediaRoot() === "ready") return;
  console.warn(
    `The media folder ${mediaRoot} is a symlink, not a folder, or owned by ` +
      "another user. Remove it or set mediaRoot, then restart the app.",
  );
};

const runStartupTasks = async () => {
  await warnIfMediaRootUnsafe();

  await sweepStaleMedia();

  await warnIfFfmpegMissing();
};

export default runStartupTasks;
