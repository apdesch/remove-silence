import analysisSampleRate from "@/lib/analysis/analysisSampleRate";

import streamTool from "./streamTool";

const pcmArgs = (sourcePath: string, channels: number) => {
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
    "-ac",
    String(channels),
    "-ar",
    String(analysisSampleRate),
    "-f",
    "f32le",
    "pipe:1",
  ];
};

const streamPcm = async (
  sourcePath: string,
  signal: AbortSignal,
  channels: number,
) => {
  const args = pcmArgs(sourcePath, channels);
  const body = await streamTool("ffmpeg", args, signal);
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "X-Sample-Format": "f32le",
      "X-Sample-Rate": String(analysisSampleRate),
      "X-Channels": String(channels),
    },
  });
};

export default streamPcm;
