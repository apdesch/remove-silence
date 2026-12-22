import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import readProgressSeconds from "@/lib/export/readProgressSeconds";
import prepareAudioFilter from "@/lib/media/prepareAudioFilter";

import runFfmpegJob from "./runFfmpegJob";

type ScrubJob = Readonly<{
  sourcePath: string;
  outputPath: string;
  durationSeconds: number;
  audio: AudioRepair;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
}>;

// Raw 48 kHz 16-bit stereo with no header, so sample n starts at byte n × 4
// and the tape fetches exact samples by byte range. Always stereo (mono is
// doubled, surround folded down), so the browser needs no channel count.
const decodeArgs = (job: ScrubJob, outputPath: string) => {
  const filter = prepareAudioFilter(job.audio);
  return [
    "-v",
    "error",
    "-nostdin",
    "-nostats",
    "-stats_period",
    "0.1",
    "-progress",
    "pipe:1",
    "-i",
    `file:${job.sourcePath}`,
    "-map",
    "0:a:0",
    ...(filter ? ["-af", filter] : []),
    "-ac",
    "2",
    "-ar",
    "48000",
    "-f",
    "s16le",
    `file:${outputPath}`,
  ];
};

const reportProgress = (job: ScrubJob, text: string) => {
  const seconds = readProgressSeconds(text);
  if (seconds === null) return;
  job.onProgress(Math.min(seconds / job.durationSeconds, 1));
};

const runDecode = (job: ScrubJob, workingPath: string) => {
  return runFfmpegJob({
    job: "Scrub audio",
    args: decodeArgs(job, workingPath),
    signal: job.signal,
    onProgress: (text) => reportProgress(job, text),
  });
};

const discard = async (workingPath: string) => {
  await rm(workingPath, { force: true });
  return false;
};

// Writes a partial file and renames it into place, so a canceled or failed
// decode can't leave a half-written one to play.
const decodeScrubAudio = async (job: ScrubJob) => {
  const workingPath = `${job.outputPath}.${randomUUID()}.partial`;

  const isDecoded = await runDecode(job, workingPath);
  if (!isDecoded) return discard(workingPath);

  await rename(workingPath, job.outputPath);
  return true;
};

export default decodeScrubAudio;
