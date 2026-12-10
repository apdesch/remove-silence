import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ProbeStream } from "./probeSchema";

import readFrameRates from "./readFrameRates";

type VideoInfo = Readonly<{
  codec: string;
  profile: string | null;
  codecTag: string | null;
  level: number | null;
  bitDepth: number;
  width: number;
  height: number;
  frameRate: FrameRate;
  nominalFrameRate: FrameRate;
  isVariableFrameRate: boolean;
}>;

// What the browser check needs to name the codec exactly (DESIGN_SPEC
// §10): 10-bit 4:2:2 ProRes and 8-bit H.264 are very different to play.
// The bit depth comes from the raw sample size, else the pixel format
// (yuv422p10le is 10-bit); without either it's 8.
const readBitDepth = (stream: ProbeStream) => {
  const raw = Number(stream.bits_per_raw_sample);
  if (Number.isInteger(raw) && raw > 0) return raw;
  const fromFormat = /p(\d+)(?:le|be)?$/.exec(stream.pix_fmt ?? "")?.[1];
  return fromFormat ? Number(fromFormat) : 8;
};

// ffprobe writes -99 for a codec with no levels (ProRes).
const readLevel = (level?: number) => {
  return level !== undefined && level > 0 ? level : null;
};

const readCodecDetails = (stream: ProbeStream) => {
  const tag = stream.codec_tag_string;
  return {
    profile: stream.profile ?? null,
    codecTag: tag && !tag.startsWith("[") ? tag : null,
    level: readLevel(stream.level),
    bitDepth: readBitDepth(stream),
  };
};

const readVideo = (stream?: ProbeStream): VideoInfo | null => {
  if (!stream) return null;
  const rates = readFrameRates(stream);
  const { frameRate, nominalFrameRate, isVariableFrameRate } = rates;
  if (!frameRate || !nominalFrameRate) return null;
  return {
    codec: stream.codec_name ?? "unknown",
    ...readCodecDetails(stream),
    width: stream.width ?? 0,
    height: stream.height ?? 0,
    frameRate,
    nominalFrameRate,
    isVariableFrameRate,
  };
};

export type { VideoInfo };
export default readVideo;
