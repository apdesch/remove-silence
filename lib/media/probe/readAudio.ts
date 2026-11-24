import type { ProbeStream } from "./probeSchema";

type AudioInfo = Readonly<{
  codec: string;
  sampleRate: number;
  channels: number;
  streamCount: number;
}>;

// The first audio stream, which detection and playback use, and how many
// audio streams there are. Null when there's no audio.
const readAudio = (streams: readonly ProbeStream[]): AudioInfo | null => {
  const audioStreams = streams.filter((stream) => {
    return stream.codec_type === "audio";
  });
  const [first] = audioStreams;
  if (!first) return null;
  return {
    codec: first.codec_name ?? "unknown",
    sampleRate: Number(first.sample_rate) || 0,
    channels: first.channels ?? 0,
    streamCount: audioStreams.length,
  };
};

export type { AudioInfo };
export default readAudio;
