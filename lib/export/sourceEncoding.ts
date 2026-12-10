import type { Encoding } from "./chooseEncoding";

import chooseContainer from "./chooseContainer";

type SourceCodecs = Readonly<{
  fileName: string;
  videoCodec: string | null;
  videoProfile: string | null;
  audioCodec: string;
}>;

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
  vp8: ["-c:v", "libvpx", "-crf", "10", "-b:v", "20M"],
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
  return videoEncoders[codec] ?? [];
};

// The PCM Matroska can't hold (a Blu-ray's, or big-endian floats), as the
// PCM that keeps every bit of it.
const matroskaPcm: Readonly<Record<string, string>> = {
  pcm_bluray: "pcm_s24le",
  pcm_dvd: "pcm_s24le",
  pcm_f32be: "pcm_f32le",
  pcm_f64be: "pcm_f64le",
  pcm_s8: "pcm_s16le",
};

const readAudioEncoder = (codec: string, muxer: string) => {
  const standIn = muxer === "matroska" ? matroskaPcm[codec] : undefined;
  return audioEncoders[codec] ?? ["-c:a", standIn ?? codec];
};

// Apple players read HEVC in MP4 and QuickTime only with the hvc1 tag.
const appleTag = (codec: string | null, muxer: string) => {
  const isApple = muxer === "mp4" || muxer === "mov";
  return codec === "hevc" && isApple ? ["-tag:v", "hvc1"] : [];
};

const isKeptVideo = (codec: string) => {
  return codec in videoEncoders || codec === "prores" || codec === "dnxhd";
};

// The codecs the file comes out with: its own, or H.264 and AAC for one
// that can't be written.
const toKeptCodecs = (source: SourceCodecs): SourceCodecs => {
  const { videoCodec, audioCodec } = source;
  const video = videoCodec && !isKeptVideo(videoCodec) ? "h264" : videoCodec;
  const isPcm = audioCodec.startsWith("pcm_");
  const audio = isPcm || audioCodec in audioEncoders ? audioCodec : "aac";
  return { ...source, videoCodec: video, audioCodec: audio };
};

const sourceEncoding = (source: SourceCodecs): Encoding => {
  const { fileName, videoCodec, audioCodec } = toKeptCodecs(source);
  const codecs = videoCodec ? [videoCodec, audioCodec] : [audioCodec];
  const container = chooseContainer(fileName, codecs);
  const video = videoCodec && readVideoEncoder(videoCodec, source.videoProfile);
  return {
    ...container,
    video: video ? [...video, ...appleTag(videoCodec, container.muxer)] : null,
    audio: readAudioEncoder(audioCodec, container.muxer),
    extra: [],
  };
};

export type { SourceCodecs };
export default sourceEncoding;
