import buildCopyArgs from "@/lib/media/playback/buildCopyArgs";
import readProgressFrame from "@/lib/media/playback/readProgressFrame";
import runFfmpegJob from "./runFfmpegJob";

type Encode = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoder: string;
  signal: AbortSignal;
  onFrame: (frame: number) => void;
}>;

const encodePlaybackCopy = (encode: Encode) => {
  return runFfmpegJob({
    args: buildCopyArgs(encode),
    signal: encode.signal,
    onProgress: (text) => {
      const frame = readProgressFrame(text);
      if (frame !== null) encode.onFrame(frame);
    },
  });
};

export default encodePlaybackCopy;
