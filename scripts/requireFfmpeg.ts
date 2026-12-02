import readPackageStatus from "./readPackageStatus.ts";

type Problems = Readonly<{ missing: string; outdated: string }>;

const problems: Problems = {
  missing: "ffmpeg and ffprobe weren't found",
  outdated: "ffmpeg is older than version 6",
};

const requireFfmpeg = () => {
  const status = readPackageStatus(["ffmpeg", "ffprobe"]);
  if (status === "ready") return;

  console.error(
    `${problems[status]}. Remove Silence needs them to read, play and ` +
      "export media.\nRun pnpm setup:system to install them, then start " +
      "again.",
  );
  process.exit(1);
};

requireFfmpeg();
