import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { StartTimecode } from "./parseStartTimecode";
import type { ProbeData, ProbeStream } from "./probeSchema";
import type { AudioInfo } from "./readAudio";
import type { VideoInfo } from "./readVideo";

import countVideoFrames from "./countVideoFrames";
import findVideoStream from "./findVideoStream";
import parseStartTimecode from "./parseStartTimecode";
import readVideo from "./readVideo";

type MediaInfo = Readonly<{
  durationSeconds: number;
  formatName: string;
  audio: AudioInfo;
  video: VideoInfo | null;
  startTimecode: StartTimecode | null;
  timeReference: number | null;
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

// A Broadcast Wave file's start, in samples since midnight: field
// recorders write it so editors and DAWs place the audio at its timecode.
const readTimeReference = (data: ProbeData) => {
  const samples = Number(data.format?.tags?.time_reference);
  return Number.isSafeInteger(samples) && samples >= 0 ? samples : null;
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
    timeReference: readTimeReference(data),
  };
};

export type { MediaInfo };
export default buildMediaInfo;
