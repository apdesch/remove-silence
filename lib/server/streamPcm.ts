import analysisSampleRate from "@/lib/analysis/analysisSampleRate";
import alignAudioFilter from "@/lib/media/alignAudioFilter";

import streamTool from "./streamTool";

type PcmSource = Readonly<{
  sourcePath: string;
  signal: AbortSignal;
  channels: number;
  audioOffset: number;
}>;

const pcmArgs = ({ sourcePath, channels, audioOffset }: PcmSource) => {
  const align = alignAudioFilter(audioOffset);
  return [
    "-v",
    "error",
    "-nostdin",
    "-i",
    `file:${sourcePath}`,
    "-map",
    "0:a:0",
    ...(align ? ["-af", align] : []),
    "-ac",
    String(channels),
    "-ar",
    String(analysisSampleRate),
    "-f",
    "f32le",
    "pipe:1",
  ];
};

const streamPcm = async (source: PcmSource) => {
  const args = pcmArgs(source);
  const body = await streamTool("ffmpeg", args, source.signal);
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "X-Sample-Format": "f32le",
      "X-Sample-Rate": String(analysisSampleRate),
      "X-Channels": String(source.channels),
    },
  });
};

export default streamPcm;
