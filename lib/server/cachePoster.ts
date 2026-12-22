import cacheFile from "./cacheFile";
import runTool from "./runTool";

// The first frame as a still, made on first use like the video index.
// False for audio-only files and frames ffmpeg can't decode.
const cachePoster = (sourcePath: string, outputPath: string) => {
  return cacheFile(outputPath, async (workingPath) => {
    const result = await runTool("ffmpeg", [
      ...["-v", "error", "-nostdin", "-i", `file:${sourcePath}`],
      ...["-map", "0:v:0", "-frames:v", "1", "-q:v", "3"],
      ...["-f", "image2", "-c:v", "mjpeg", "-y", `file:${workingPath}`],
    ], { timeoutMs: 60_000, job: "Poster" });
    return result.ok;
  });
};

export default cachePoster;
