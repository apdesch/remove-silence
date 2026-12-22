import { randomUUID } from "node:crypto";
import { open, rename, rm } from "node:fs/promises";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import prepareAudioFilter from "@/lib/media/prepareAudioFilter";
import readWavDuration from "@/lib/media/readWavDuration";

import isDiskFull from "./isDiskFull";
import runTool from "./runTool";

type DecodeFailure = "unreadable" | "disk-full";

type DecodeResult =
  | { ok: true; durationSeconds: number }
  | { ok: false; reason: DecodeFailure };

const headerBytes = 64 * 1024;
const decodeTimeoutMilliseconds = 10 * 60 * 1000;

type DecodeJob = Readonly<{
  sourcePath: string;
  outputPath: string;
  audio: AudioRepair;
}>;

const decodeArgs = ({ sourcePath, audio }: DecodeJob, outputPath: string) => {
  const filter = prepareAudioFilter(audio);
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
    ...(filter ? ["-af", filter] : []),
    "-c:a",
    "pcm_s16le",
    "-f",
    "wav",
    `file:${outputPath}`,
  ];
};

const readHeader = async (path: string) => {
  const file = await open(path, "r");
  try {
    const buffer = new Uint8Array(headerBytes);
    const { bytesRead } = await file.read(buffer, 0, headerBytes, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await file.close();
  }
};

const runDecode = async (job: DecodeJob, workingPath: string) => {
  const args = decodeArgs(job, workingPath);
  return runTool("ffmpeg", args, {
    timeoutMs: decodeTimeoutMilliseconds,
    job: "Playback audio",
  });
};

const discard = async (
  workingPath: string,
  reason: DecodeFailure = "unreadable",
): Promise<DecodeResult> => {
  await rm(workingPath, { force: true });
  return { ok: false, reason };
};

// ffmpeg decodes the audio once into a WAV next to the source. Its length is
// the exact decoded length (MP3 padding removed), and the player streams it,
// so playback, detection and exports all share ffmpeg's timing.
const decodePlaybackAudio = async (job: DecodeJob): Promise<DecodeResult> => {
  const workingPath = `${job.outputPath}.${randomUUID()}.partial`;

  const decoded = await runDecode(job, workingPath);
  if (!decoded.ok) {
    const isFull = isDiskFull(decoded.stderr);
    return discard(workingPath, isFull ? "disk-full" : "unreadable");
  }

  const durationSeconds = readWavDuration(await readHeader(workingPath));
  if (durationSeconds === null) return discard(workingPath);

  await rename(workingPath, job.outputPath);
  return { ok: true, durationSeconds };
};

export type { DecodeResult };
export default decodePlaybackAudio;
