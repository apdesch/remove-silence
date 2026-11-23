import streamTool from "./streamTool";

const pcmSampleRate = 16_000;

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
    String(pcmSampleRate),
    "-f",
    "f32le",
    "pipe:1",
  ];
};

const streamPcm = (
  sourcePath: string,
  signal: AbortSignal,
  channels: number,
) => {
  const body = streamTool("ffmpeg", pcmArgs(sourcePath, channels), signal);
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "X-Sample-Format": "f32le",
      "X-Sample-Rate": String(pcmSampleRate),
      "X-Channels": String(channels),
    },
  });
};

export default streamPcm;
