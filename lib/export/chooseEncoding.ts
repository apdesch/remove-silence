import type { SourceCodecs } from "./sourceEncoding";

import sourceEncoding from "./sourceEncoding";

type MediaFormat = "source" | "mp4" | "mov" | "wav" | "mp3" | "ogg";

type Encoding = Readonly<{
  extension: string;
  muxer: string;
  video: readonly string[] | null;
  audio: readonly string[];
  extra: readonly string[];
}>;

// QuickTime and WAV write PCM: 24-bit here, the source's own via toPcm.
const fixedEncodings: Readonly<Record<string, Encoding>> = {
  mp4: {
    extension: "mp4",
    muxer: "mp4",
    video: [
      ...["-c:v", "libx264", "-preset", "medium", "-crf", "18"],
      ...["-pix_fmt", "yuv420p"],
    ],
    audio: ["-c:a", "aac", "-b:a", "256k"],
    extra: ["-movflags", "+faststart"],
  },
  mov: {
    extension: "mov",
    muxer: "mov",
    video: [
      ...["-c:v", "prores_ks", "-profile:v", "2", "-vendor", "apl0"],
      ...["-pix_fmt", "yuv422p10le"],
    ],
    audio: ["-c:a", "pcm_s24le"],
    extra: [],
  },
  wav: {
    extension: "wav",
    muxer: "wav",
    video: null,
    audio: ["-c:a", "pcm_s24le"],
    extra: [],
  },
  // LAME writes its delay and padding in the file, so decoders (ffmpeg's
  // included) trim them and the length stays exact.
  mp3: {
    extension: "mp3",
    muxer: "mp3",
    video: null,
    audio: ["-c:a", "libmp3lame", "-q:a", "2"],
    extra: [],
  },
  ogg: {
    extension: "ogg",
    muxer: "ogg",
    video: null,
    audio: ["-c:a", "libvorbis", "-q:a", "6"],
    extra: [],
  },
};

// The PCM formats both containers hold. WAV has no big-endian PCM, so a
// big-endian source keeps its depth as little-endian.
const keptPcm = new Set([
  "pcm_s16le",
  "pcm_s24le",
  "pcm_s32le",
  "pcm_f32le",
  "pcm_f64le",
]);

// A PCM source keeps its own sample format, so 32-bit float keeps peaks
// above full scale that 24-bit would clip (#140); anything else is
// decoded audio, kept at 24-bit.
const toPcm = (encoding: Encoding, audioCodec: string): Encoding => {
  const littleEndian = audioCodec.replace(/be$/, "le");
  const codec = keptPcm.has(littleEndian) ? littleEndian : "pcm_s24le";
  return { ...encoding, audio: ["-c:a", codec] };
};

const pcmFormats = new Set(["mov", "wav"]);

// The container and encoders for a format (DESIGN_SPEC §10). Same as source
// matches the original's container and codecs; a file with no picture
// never gets one.
const chooseEncoding = (
  format: MediaFormat,
  source: SourceCodecs,
): Encoding => {
  const fixed = format === "source" ? undefined : fixedEncodings[format];
  const isPcm = fixed && pcmFormats.has(format);
  const chosen = isPcm ? toPcm(fixed, source.audioCodec) : fixed;
  const encoding = chosen ?? sourceEncoding(source);
  if (source.videoCodec) return encoding;
  return { ...encoding, video: null };
};

export type { Encoding, MediaFormat };
export default chooseEncoding;
