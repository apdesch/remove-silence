import runTool from "./runTool";

type FfmpegStatus = Readonly<{
  isReady: boolean;
  ffmpegVersion: string | null;
  ffprobeVersion: string | null;
}>;

const parseVersion = (output: string) => {
  return /^\S+ version (\S+)/.exec(output)?.[1] ?? null;
};

const readVersion = async (command: string) => {
  const result = await runTool(command, ["-version"]);
  if (!result.ok) return null;
  return parseVersion(result.stdout);
};

const checkFfmpeg = async (): Promise<FfmpegStatus> => {
  const [ffmpegVersion, ffprobeVersion] = await Promise.all([
    readVersion("ffmpeg"),
    readVersion("ffprobe")
  ]);
  return {
    isReady: ffmpegVersion !== null && ffprobeVersion !== null,
    ffmpegVersion,
    ffprobeVersion
  };
};

export { checkFfmpeg, parseVersion };
