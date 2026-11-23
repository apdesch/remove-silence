type MimeRule = Readonly<{
  formats: readonly string[];
  video: string;
  audio: string;
}>;

const FALLBACK_TYPE = "application/octet-stream";
const MIME_RULES: readonly MimeRule[] = [
  {
    formats: ["mp4", "mov"],
    video: "video/mp4",
    audio: "audio/mp4"
  },
  {
    formats: ["webm", "matroska"],
    video: "video/webm",
    audio: "audio/webm"
  },
  {
    formats: ["ogg"],
    video: "video/ogg",
    audio: "audio/ogg"
  },
  {
    formats: ["mp3"],
    video: "audio/mpeg",
    audio: "audio/mpeg"
  },
  {
    formats: ["wav"],
    video: "audio/wav",
    audio: "audio/wav"
  },
  {
    formats: ["flac"],
    video: "audio/flac",
    audio: "audio/flac"
  }
];

const mimeTypeFor = (formatName: string, hasVideo: boolean) => {
  const formats = formatName.split(",");
  const rule = MIME_RULES.find((candidate) => {
    return candidate.formats.some((format) => formats.includes(format));
  });
  if (!rule) return FALLBACK_TYPE;
  if (hasVideo) return rule.video;
  return rule.audio;
};

export default mimeTypeFor;
