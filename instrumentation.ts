const register = async () => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { checkFfmpeg } = await import("@/lib/server/checkFfmpeg");
  const status = await checkFfmpeg();
  if (status.isReady) return;
  console.warn(
    "ffmpeg or ffprobe wasn't found on PATH. " +
      "Install ffmpeg and restart the app."
  );
};

export { register };
