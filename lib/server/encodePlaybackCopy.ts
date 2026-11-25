import { spawn } from "node:child_process";
import buildCopyArgs from "@/lib/media/playback/buildCopyArgs";
import readProgressFrame from "@/lib/media/playback/readProgressFrame";

type Encode = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoder: string;
  signal: AbortSignal;
  onFrame: (frame: number) => void;
}>;

// True when ffmpeg finished; false if it failed, couldn't start or was
// cancelled through the signal.
const encodePlaybackCopy = (encode: Encode) => {
  const child = spawn("ffmpeg", buildCopyArgs(encode), {
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
    signal: encode.signal,
  });
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (text: string) => {
    const frame = readProgressFrame(text);
    if (frame !== null) encode.onFrame(frame);
  });
  return new Promise<boolean>((resolve) => {
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
};

export default encodePlaybackCopy;
