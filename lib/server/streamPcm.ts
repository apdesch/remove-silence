import streamTool from "./streamTool";

const pcmSampleRate = 16_000;

const pcmArgs = (sourcePath: string) => {
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
    "-ac",
    "1",
    "-ar",
    String(pcmSampleRate),
    "-f",
    "f32le",
    "pipe:1",
  ];
};

const streamPcm = (sourcePath: string, signal: AbortSignal) => {
  const body = streamTool("ffmpeg", pcmArgs(sourcePath), signal);
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "X-Sample-Format": "f32le",
      "X-Sample-Rate": String(pcmSampleRate),
    },
  });
};

export default streamPcm;
