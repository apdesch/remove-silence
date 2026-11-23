import { checkFfmpeg } from "./checkFfmpeg";
import { MEDIA_ROOT, ensureMediaRoot } from "./mediaRoot";
import sweepStaleMedia from "./sweepStaleMedia";

const warnIfFfmpegMissing = async () => {
  const status = await checkFfmpeg();
  if (status.isReady) return;
  console.warn(
    "ffmpeg or ffprobe wasn't found on PATH. " +
      "Install ffmpeg and restart the app."
  );
};

const warnIfMediaRootUnsafe = async () => {
  if (await ensureMediaRoot() === "ready") return;
  console.warn(
    `The media folder ${MEDIA_ROOT} is a symlink, not a folder, or owned by ` +
      "another user. Remove it or set MEDIA_ROOT, then restart the app."
  );
};

const runStartupTasks = async () => {
  await warnIfMediaRootUnsafe();

  await sweepStaleMedia();

  await warnIfFfmpegMissing();
};

export default runStartupTasks;
