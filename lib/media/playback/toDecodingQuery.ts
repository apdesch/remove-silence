import type { UploadedVideo } from "@/lib/media/uploadMedia";

type QueryBuilder = (video: UploadedVideo) => string | null;

const hex = (value: number) => value.toString(16).padStart(2, "0");

// The first byte of an avc1 codec string, by ffprobe's profile name.
const avcProfiles: Readonly<Record<string, number>> = {
  "Baseline": 0x42,
  "Constrained Baseline": 0x42,
  "Main": 0x4d,
  "High": 0x64,
  "High 10": 0x6e,
  "High 4:2:2": 0x7a,
  "High 4:4:4 Predictive": 0xf4,
};

const avc: QueryBuilder = ({ profile, level }) => {
  const profileByte = avcProfiles[profile ?? ""];
  if (profileByte === undefined || level === null) return null;
  return `video/mp4; codecs="avc1.${hex(profileByte)}00${hex(level)}"`;
};

const hevc: QueryBuilder = ({ bitDepth, level }) => {
  const profile = bitDepth > 8 ? "2.4" : "1.6";
  return `video/mp4; codecs="hvc1.${profile}.L${level ?? 120}.B0"`;
};

const builders: Readonly<Record<string, QueryBuilder>> = {
  h264: avc,
  hevc,
  vp8: () => 'video/webm; codecs="vp8"',
  vp9: ({ bitDepth }) => {
    const profile = bitDepth > 8 ? "02" : "00";
    return `video/webm; codecs="vp09.${profile}.10.${hex(bitDepth)}"`;
  },
  av1: ({ bitDepth }) => `video/mp4; codecs="av01.0.08M.${hex(bitDepth)}"`,
  prores: ({ codecTag }) => {
    return codecTag ? `video/quicktime; codecs="${codecTag}"` : null;
  },
};

// The content type to ask the browser about (MediaCapabilities, or
// canPlayType), naming the codec exactly: profile, level and bit depth
// decide whether it plays. Null for codecs no browser plays (DNxHD,
// MPEG-2…), which always get a playback copy.
const toDecodingQuery = (video: UploadedVideo) => {
  return builders[video.codec]?.(video) ?? null;
};

export default toDecodingQuery;
