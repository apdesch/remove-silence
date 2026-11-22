import streamTool from "./streamTool";

const PCM_SAMPLE_RATE = 16_000;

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
    String(PCM_SAMPLE_RATE),
    "-f",
    "f32le",
    "pipe:1"
  ];
};

const streamPcm = (sourcePath: string, signal: AbortSignal) => {
  const body = streamTool("ffmpeg", pcmArgs(sourcePath), signal);
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "X-Sample-Format": "f32le",
      "X-Sample-Rate": String(PCM_SAMPLE_RATE)
    }
  });
};

export default streamPcm;
