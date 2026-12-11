import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { StartTimecode } from "./parseStartTimecode";
import type { ProbeData, ProbeStream } from "./probeSchema";
import type { AudioInfo } from "./readAudio";
import type { TrackTiming } from "./readAudioOffset";
import type { VideoInfo } from "./readVideo";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import countVideoFrames from "./countVideoFrames";
import findVideoStream from "./findVideoStream";
import measureFrames from "./measureFrames";
import parseStartTimecode from "./parseStartTimecode";
import readAudioOffset from "./readAudioOffset";
import readDuration from "./readDuration";
import readVideo from "./readVideo";

type MediaInfo = Readonly<{
  durationSeconds: number;
  storesLength: boolean;
  formatName: string;
  audio: AudioInfo;
  video: VideoInfo | null;
  startTimecode: StartTimecode | null;
  timeReference: number | null;
}>;

type Probe = Readonly<{
  data: ProbeData;
  audio: AudioInfo;
  timing: TrackTiming;
}>;

const findTimecodeTag = (
  streams: readonly ProbeStream[],
  formatTag?: string,
) => {
  const tagged = streams.find((stream) => stream.tags?.timecode);
  return tagged?.tags?.timecode ?? formatTag;
};

const toSeconds = (frames: number | null, rate: FrameRate) => {
  if (frames === null) return null;
  return (frames * rate.denominator) / rate.numerator;
};

// Counted at a steady rate; at one that varies, the frames' own times say
// how long they last.
const readVideoLength = (
  stream: ProbeStream | undefined,
  video: VideoInfo | null,
  { frameCount, frameTimes }: TrackTiming,
) => {
  if (!stream || !video) return null;
  const rate = video.frameRate;
  const measured = video.isVariableFrameRate && measureFrames(frameTimes);
  const frames = measured
    ? Math.round(measured.seconds * toFramesPerSecond(rate))
    : countVideoFrames(stream, rate, frameCount);
  return toSeconds(frames, rate);
};

// A Broadcast Wave file's start, in samples since midnight: field
// recorders write it so editors and DAWs place the audio at its timecode.
const readTimeReference = (data: ProbeData) => {
  const samples = Number(data.format?.tags?.time_reference);
  return Number.isSafeInteger(samples) && samples >= 0 ? samples : null;
};

// With a video, its first frame is time zero, and the audio lines up to it.
const alignAudio = (probe: Probe, video: VideoInfo | null, length: number) => {
  const { audio, timing } = probe;
  if (!video) return audio;
  const lengths = { sampleRate: audio.sampleRate, durationSeconds: length };
  return { ...audio, offsetSamples: readAudioOffset(timing, lengths) };
};

// The upload's details. A video's length comes from its own counted
// frames; audio-only files use the container's length until the decoded
// WAV replaces it.
const buildMediaInfo = (probe: Probe, containerSeconds: number): MediaInfo => {
  const { streams, format } = probe.data;
  const timecodeTag = findTimecodeTag(streams, format?.tags?.timecode);
  const videoStream = findVideoStream(streams);
  const video = readVideo(videoStream, probe.timing.frameTimes);
  const videoSeconds = readVideoLength(videoStream, video, probe.timing);
  const durationSeconds = videoSeconds ?? containerSeconds;
  return {
    durationSeconds,
    storesLength: readDuration(format?.duration) !== null,
    formatName: format?.format_name ?? "unknown",
    audio: alignAudio(probe, video, durationSeconds),
    video,
    startTimecode: parseStartTimecode(timecodeTag),
    timeReference: readTimeReference(probe.data),
  };
};

export type { MediaInfo };
export default buildMediaInfo;
