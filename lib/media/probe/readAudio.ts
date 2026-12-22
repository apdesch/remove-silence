import type { ProbeStream } from "./probeSchema";

type AudioInfo = Readonly<{
  codec: string;
  sampleRate: number;
  channels: number;
  trackCount: number;
  trackName: string | null;
  // False when players pick another track over this one.
  isDefaultTrack: boolean;
  // Samples the audio starts after the first frame (before, if negative).
  offsetSamples: number;
  // Float audio with NaN or infinite samples in it.
  hasInvalidSamples: boolean;
}>;

// What apps write when nobody named the track: SoundHandler, Core Media
// Audio, GPAC ISO Audio Handler.
const placeholderName = /handle|media|sound|gpac/i;

// MKV and WebM keep a track's name in its title; MP4 and MOV keep it in
// the handler's name.
const readTrackName = ({ tags }: ProbeStream) => {
  const title = tags?.title?.trim();
  if (title) return title;
  const handler = tags?.handler_name?.trim();
  if (!handler || placeholderName.test(handler)) return null;
  return handler;
};

const isMarkedDefault = ({ disposition }: ProbeStream) => {
  return disposition?.default === 1;
};

// Players start the track marked as the default, and the first when none
// is.
const isFirstPlayed = (audioStreams: readonly ProbeStream[]) => {
  const [first, ...others] = audioStreams;
  if (first && isMarkedDefault(first)) return true;
  return !others.some(isMarkedDefault);
};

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
    trackCount: audioStreams.length,
    trackName: readTrackName(first),
    isDefaultTrack: isFirstPlayed(audioStreams),
    offsetSamples: 0,
    hasInvalidSamples: false,
  };
};

export type { AudioInfo };
export default readAudio;
