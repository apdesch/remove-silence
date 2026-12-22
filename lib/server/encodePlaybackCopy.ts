import { rm } from "node:fs/promises";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import buildCopyArgs from "@/lib/media/playback/buildCopyArgs";
import readProgressFrame from "@/lib/media/playback/readProgressFrame";

import runFfmpegJob from "./runFfmpegJob";

type Encode = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoder: string;
  audio: AudioRepair;
  isBackground: boolean;
  signal: AbortSignal;
  onFrame: (frame: number) => void;
}>;

// Starts from no output: a hardware encoder with no device fails after
// creating an empty file, which ffmpeg then refuses to overwrite when the
// next encoder tries.
const encodePlaybackCopy = async (encode: Encode) => {
  await rm(encode.outputPath, { force: true });
  return runFfmpegJob({
    job: "Playback copy",
    args: buildCopyArgs(encode),
    signal: encode.signal,
    isLowPriority: encode.isBackground,
    onProgress: (text) => {
      const frame = readProgressFrame(text);
      if (frame !== null) encode.onFrame(frame);
    },
  });
};

export default encodePlaybackCopy;
