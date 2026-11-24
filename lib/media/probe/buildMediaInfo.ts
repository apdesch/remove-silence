import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import countVideoFrames from "./countVideoFrames";
import findVideoStream from "./findVideoStream";
import parseStartTimecode, {
  type StartTimecode,
} from "./parseStartTimecode";
import type { ProbeData, ProbeStream } from "./probeSchema";
import type { AudioInfo } from "./readAudio";
import readVideo, { type VideoInfo } from "./readVideo";

type MediaInfo = Readonly<{
  durationSeconds: number;
  formatName: string;
  audio: AudioInfo;
  video: VideoInfo | null;
  startTimecode: StartTimecode | null;
}>;

const findTimecodeTag = (
  streams: readonly ProbeStream[],
  formatTag?: string,
) => {
  const tagged = streams.find((stream) => stream.tags?.timecode);
  return tagged?.tags?.timecode ?? formatTag;
};

const readVideoDuration = (stream?: ProbeStream, rate?: FrameRate) => {
  if (!stream || !rate) return null;
  const frames = countVideoFrames(stream, rate);
  if (frames === null) return null;
  return (frames * rate.denominator) / rate.numerator;
};

// The upload's details. A video's length comes from its own counted
// frames; audio-only files use the container's length until the decoded
// WAV replaces it.
const buildMediaInfo = (
  data: ProbeData,
  audio: AudioInfo,
  containerSeconds: number,
): MediaInfo => {
  const { streams, format } = data;
  const timecodeTag = findTimecodeTag(streams, format?.tags?.timecode);
  const videoStream = findVideoStream(streams);
  const video = readVideo(videoStream);
  const videoSeconds = readVideoDuration(videoStream, video?.frameRate);
  return {
    durationSeconds: videoSeconds ?? containerSeconds,
    formatName: format?.format_name ?? "unknown",
    audio,
    video,
    startTimecode: parseStartTimecode(timecodeTag),
  };
};

export type { MediaInfo };
export default buildMediaInfo;
