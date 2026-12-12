import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";

import runFfmpegJob from "./runFfmpegJob";

// The first frame as a still, made on first use like the video index, into
// a partial file renamed into place so racing requests can't serve half of
// one. False for audio-only files and frames ffmpeg can't decode.
const cachePoster = async (sourcePath: string, outputPath: string) => {
  const workingPath = `${outputPath}.${randomUUID()}.partial`;
  const isMade = await runFfmpegJob({
    job: "poster",
    args: [
      "-v", "error", "-nostdin", "-i", sourcePath,
      "-map", "0:v:0", "-frames:v", "1", "-q:v", "3",
      "-f", "image2", "-c:v", "mjpeg", "-y", workingPath,
    ],
    signal: new AbortController().signal,
    onProgress: () => undefined,
  });
  if (!isMade) {
    await rm(workingPath, { force: true });
    return false;
  }
  await rename(workingPath, outputPath);
  return true;
};

export default cachePoster;
