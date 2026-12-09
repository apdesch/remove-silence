import type { Encoding } from "./chooseEncoding";

type SourceCodecs = Readonly<{
  fileName: string;
  videoCodec: string | null;
  videoProfile: string | null;
  audioCodec: string;
}>;

type Container = Readonly<{ extension: string; muxer: string }>;

const containers: Readonly<Record<string, string>> = {
  mp4: "mp4",
  m4v: "mp4",
  mov: "mov",
  m4a: "ipod",
  mkv: "matroska",
  webm: "webm",
  avi: "avi",
  mxf: "mxf",
  wav: "wav",
  aif: "aiff",
  aiff: "aiff",
  mp3: "mp3",
  ogg: "ogg",
  oga: "ogg",
  opus: "ogg",
  flac: "flac",
  aac: "adts",
};

// Matroska holds any codec, so an unusual container still exports.
const fallbackContainer: Container = { extension: "mkv", muxer: "matroska" };

const proresProfiles: Readonly<Record<string, string>> = {
  "Proxy": "0",
  "LT": "1",
  "Standard": "2",
  "HQ": "3",
  "4444": "4",
  "4444 XQ": "5",
};

const videoEncoders: Readonly<Record<string, readonly string[]>> = {
  h264: ["-c:v", "libx264", "-preset", "medium", "-crf", "18"],
  hevc: ["-c:v", "libx265", "-preset", "medium", "-crf", "20"],
  vp9: ["-c:v", "libvpx-vp9", "-crf", "31", "-b:v", "0"],
  av1: ["-c:v", "libsvtav1", "-crf", "30"],
  mpeg2video: ["-c:v", "mpeg2video", "-q:v", "2"],
  mpeg4: ["-c:v", "mpeg4", "-q:v", "2"],
  mjpeg: ["-c:v", "mjpeg", "-q:v", "2"],
};

const audioEncoders: Readonly<Record<string, readonly string[]>> = {
  aac: ["-c:a", "aac", "-b:a", "256k"],
  mp3: ["-c:a", "libmp3lame", "-q:a", "0"],
  opus: ["-c:a", "libopus", "-b:a", "192k"],
  vorbis: ["-c:a", "libvorbis", "-q:a", "6"],
  flac: ["-c:a", "flac"],
  alac: ["-c:a", "alac"],
  ac3: ["-c:a", "ac3", "-b:a", "448k"],
};

const readContainer = (fileName: string): Container => {
  const extension = fileName.split(".").at(-1)?.toLowerCase() ?? "";
  const muxer = fileName.includes(".") ? containers[extension] : undefined;
  return muxer ? { extension, muxer } : fallbackContainer;
};

const proresEncoder = (profile: string | null) => {
  const id = proresProfiles[profile ?? ""] ?? "2";
  return ["-c:v", "prores_ks", "-profile:v", id, "-vendor", "apl0"];
};

// DNxHD's fixed bitrates are tied to frame sizes, so it comes out as
// DNxHR HQ, its modern equivalent; DNxHR keeps its own profile.
const dnxhrEncoder = (profile: string | null) => {
  const name = (profile ?? "").toLowerCase().replace(" ", "_");
  const dnxhr = name.startsWith("dnxhr_") ? name : "dnxhr_hq";
  return ["-c:v", "dnxhd", "-profile:v", dnxhr];
};

const readVideoEncoder = (codec: string, profile: string | null) => {
  if (codec === "prores") return proresEncoder(profile);
  if (codec === "dnxhd") return dnxhrEncoder(profile);
  return videoEncoders[codec] ?? videoEncoders.h264 ?? [];
};

// PCM keeps its exact sample format; anything unknown becomes AAC.
const readAudioEncoder = (codec: string) => {
  if (codec.startsWith("pcm_")) return ["-c:a", codec];
  return audioEncoders[codec] ?? audioEncoders.aac ?? [];
};

// Apple players read HEVC in MP4 and QuickTime only with the hvc1 tag.
const appleTag = (codec: string | null, muxer: string) => {
  const isApple = muxer === "mp4" || muxer === "mov";
  return codec === "hevc" && isApple ? ["-tag:v", "hvc1"] : [];
};

const sourceEncoding = (source: SourceCodecs): Encoding => {
  const { videoCodec } = source;
  const container = readContainer(source.fileName);
  const video = videoCodec && readVideoEncoder(videoCodec, source.videoProfile);
  return {
    ...container,
    video: video ? [...video, ...appleTag(videoCodec, container.muxer)] : null,
    audio: readAudioEncoder(source.audioCodec),
    extra: [],
  };
};

export type { SourceCodecs };
export default sourceEncoding;
