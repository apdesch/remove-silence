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

// 24-bit PCM keeps whatever the source had, 16- or 24-bit.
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

// The container and encoders for a format (DESIGN_SPEC §10). Same as source
// matches the original's container and codecs; a file with no picture
// never gets one.
const chooseEncoding = (
  format: MediaFormat,
  source: SourceCodecs,
): Encoding => {
  const fixed = format === "source" ? undefined : fixedEncodings[format];
  const encoding = fixed ?? sourceEncoding(source);
  if (source.videoCodec) return encoding;
  return { ...encoding, video: null };
};

export type { Encoding, MediaFormat };
export default chooseEncoding;
