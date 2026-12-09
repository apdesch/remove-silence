import { randomUUID } from "node:crypto";
import { open, rename, rm } from "node:fs/promises";

import readWavDuration from "@/lib/media/readWavDuration";

import isDiskFull from "./isDiskFull";
import runTool from "./runTool";

type DecodeFailure = "unreadable" | "disk-full";

type DecodeResult =
  | { ok: true; durationSeconds: number }
  | { ok: false; reason: DecodeFailure };

const headerBytes = 64 * 1024;
const decodeTimeoutMilliseconds = 10 * 60 * 1000;

const decodeArgs = (sourcePath: string, outputPath: string) => {
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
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

const runDecode = async (sourcePath: string, workingPath: string) => {
  const args = decodeArgs(sourcePath, workingPath);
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
const decodePlaybackAudio = async (
  sourcePath: string,
  outputPath: string,
): Promise<DecodeResult> => {
  const workingPath = `${outputPath}.${randomUUID()}.partial`;

  const decoded = await runDecode(sourcePath, workingPath);
  if (!decoded.ok) {
    const isFull = isDiskFull(decoded.stderr);
    return discard(workingPath, isFull ? "disk-full" : "unreadable");
  }

  const durationSeconds = readWavDuration(await readHeader(workingPath));
  if (durationSeconds === null) return discard(workingPath);

  await rename(workingPath, outputPath);
  return { ok: true, durationSeconds };
};

export type { DecodeResult };
export default decodePlaybackAudio;
