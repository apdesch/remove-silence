import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ProbeStream } from "./probeSchema";
import readFrameRates from "./readFrameRates";

type VideoInfo = Readonly<{
  codec: string;
  width: number;
  height: number;
  frameRate: FrameRate;
  isVariableFrameRate: boolean;
}>;

const readVideo = (stream?: ProbeStream): VideoInfo | null => {
  if (!stream) return null;
  const { frameRate, isVariableFrameRate } = readFrameRates(stream);
  if (!frameRate) return null;
  return {
    codec: stream.codec_name ?? "unknown",
    width: stream.width ?? 0,
    height: stream.height ?? 0,
    frameRate,
    isVariableFrameRate,
  };
};

export type { VideoInfo };
export default readVideo;
