import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";

import runTool from "./runTool";

const decodeTimeoutMilliseconds = 10 * 60 * 1000;

// Raw 48 kHz 16-bit stereo with no header, so sample n starts at byte n × 4
// and the tape fetches exact samples by byte range. Always stereo (mono is
// doubled, surround folded down), so the browser needs no channel count.
const decodeArgs = (sourcePath: string, outputPath: string) => {
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
    "-ac",
    "2",
    "-ar",
    "48000",
    "-f",
    "s16le",
    `file:${outputPath}`,
  ];
};

const runDecode = async (sourcePath: string, workingPath: string) => {
  const args = decodeArgs(sourcePath, workingPath);
  const result = await runTool("ffmpeg", args, {
    timeoutMs: decodeTimeoutMilliseconds,
    job: "Scrub audio",
  });
  return result.ok;
};

const discard = async (workingPath: string) => {
  await rm(workingPath, { force: true });
  return false;
};

// Decoded on first use, not at upload, so uploads stay fast. Each decode
// writes its own partial file and renames it into place, so two requests
// racing for the same file can't leave a half-written one.
const decodeScrubAudio = async (sourcePath: string, outputPath: string) => {
  const workingPath = `${outputPath}.${randomUUID()}.partial`;

  const isDecoded = await runDecode(sourcePath, workingPath);
  if (!isDecoded) return discard(workingPath);

  await rename(workingPath, outputPath);
  return true;
};

export default decodeScrubAudio;
