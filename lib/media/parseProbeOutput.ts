import { z } from "zod";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type StartTimecode = Readonly<{ text: string; dropFrame: boolean }>;
type MediaInfo = Readonly<{
  durationSeconds: number;
  formatName: string;
  audio: Readonly<{
    codec: string;
    sampleRate: number;
    channels: number;
    streamCount: number;
  }>;
  video: Readonly<{
    codec: string;
    width: number;
    height: number;
    frameRate: FrameRate;
    isVariableFrameRate: boolean;
  }> | null;
  startTimecode: StartTimecode | null;
}>;
type ProbeError = "unreadable" | "no-audio" | "invalid-duration";
type ProbeResult =
  | Readonly<{ ok: true; info: MediaInfo }>
  | Readonly<{ ok: false; error: ProbeError }>;

const tagsSchema = z.record(z.string(), z.string()).optional();
const streamSchema = z.object({
  codec_type: z.string().optional(),
  codec_name: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  r_frame_rate: z.string().optional(),
  avg_frame_rate: z.string().optional(),
  sample_rate: z.string().optional(),
  channels: z.number().optional(),
  duration: z.string().optional(),
  nb_frames: z.string().optional(),
  nb_read_packets: z.string().optional(),
  disposition: z.object({ attached_pic: z.number().optional() }).optional(),
  tags: tagsSchema,
});
const probeSchema = z.object({
  streams: z.array(streamSchema).default([]),
  format: z
    .object({
      duration: z.string().optional(),
      format_name: z.string().optional(),
      tags: tagsSchema,
    })
    .optional(),
});

type ProbeStream = z.infer<typeof streamSchema>;
type ProbeData = z.infer<typeof probeSchema>;
type AudioInfo = MediaInfo["audio"];

const variableFrameRateTolerance = 0.01;
const timecodePattern = /^\d{2}:\d{2}:\d{2}[:;.]\d{2,3}$/;

const parseFrameRate = (text?: string): FrameRate | null => {
  const match = /^(\d+)\/(\d+)$/.exec(text ?? "");
  const numerator = Number(match?.[1]);
  const denominator = Number(match?.[2]);
  if (!(numerator > 0) || !(denominator > 0)) return null;
  return { numerator, denominator };
};

const toFramesPerSecond = (rate: FrameRate) => {
  return rate.numerator / rate.denominator;
};

const parseStartTimecode = (text?: string): StartTimecode | null => {
  if (!text || !timecodePattern.test(text)) return null;
  const isDropFrame = /[;.]\d+$/.test(text);
  return {
    text: text.replace(/[;.](\d+)$/, isDropFrame ? ";$1" : ":$1"),
    dropFrame: isDropFrame,
  };
};

const isPicture = (stream: ProbeStream) => {
  return stream.disposition?.attached_pic === 1;
};

const ratesDiffer = (first: FrameRate, second: FrameRate) => {
  const difference = toFramesPerSecond(first) - toFramesPerSecond(second);
  return Math.abs(difference) > variableFrameRateTolerance;
};

const readFrameRates = (stream: ProbeStream) => {
  const realRate = parseFrameRate(stream.r_frame_rate);
  const averageRate = parseFrameRate(stream.avg_frame_rate);
  const hasBothRates = realRate !== null && averageRate !== null;
  const isVariableFrameRate =
    hasBothRates && ratesDiffer(realRate, averageRate);
  const steadyRate = realRate ?? averageRate;
  return {
    frameRate: isVariableFrameRate ? averageRate : steadyRate,
    isVariableFrameRate,
  };
};

const readVideo = (stream?: ProbeStream) => {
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

const readAudio = (streams: readonly ProbeStream[]) => {
  const audioStreams = streams.filter((stream) => {
    return stream.codec_type === "audio";
  });
  const [first] = audioStreams;
  if (!first) return null;
  return {
    codec: first.codec_name ?? "unknown",
    sampleRate: Number(first.sample_rate) || 0,
    channels: first.channels ?? 0,
    streamCount: audioStreams.length,
  };
};

const readDuration = (duration?: string) => {
  const seconds = Number(duration);
  const isUsable = seconds > 0 && Number.isFinite(seconds);
  if (!isUsable) return null;
  return seconds;
};

const findVideoStream = (streams: readonly ProbeStream[]) => {
  return streams.find((stream) => {
    return stream.codec_type === "video" && !isPicture(stream);
  });
};

const findTimecodeTag = (
  streams: readonly ProbeStream[],
  formatTag?: string,
) => {
  const tagged = streams.find((stream) => stream.tags?.timecode);
  return tagged?.tags?.timecode ?? formatTag;
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const fail = (error: ProbeError): ProbeResult => {
  return { ok: false, error };
};

const readWholeNumber = (text?: string) => {
  const value = Number(text);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
};

// The video track's own frame count: packets counted while probing (exact
// in every container, including WebM), then the stored count, then the
// track's length. The container's length often includes longer audio.
const countVideoFrames = (stream: ProbeStream, rate: FrameRate) => {
  const counted = readWholeNumber(stream.nb_read_packets);
  const stored = readWholeNumber(stream.nb_frames);
  const trackSeconds = readDuration(stream.duration);
  const framesPerSecond = rate.numerator / rate.denominator;
  const estimated = trackSeconds && Math.round(trackSeconds * framesPerSecond);
  return counted ?? stored ?? (estimated || null);
};

const readVideoDuration = (
  stream: ProbeStream | undefined,
  rate: FrameRate | undefined,
) => {
  if (!stream || !rate) return null;
  const frames = countVideoFrames(stream, rate);
  if (frames === null) return null;
  return (frames * rate.denominator) / rate.numerator;
};

const buildInfo = (
  data: ProbeData,
  audio: AudioInfo,
  containerSeconds: number,
) => {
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

const parseProbeOutput = (output: string): ProbeResult => {
  const parsed = probeSchema.safeParse(parseJson(output));
  if (!parsed.success) return fail("unreadable");

  const audio = readAudio(parsed.data.streams);
  if (!audio) return fail("no-audio");

  const durationSeconds = readDuration(parsed.data.format?.duration);
  if (durationSeconds === null) return fail("invalid-duration");

  return { ok: true, info: buildInfo(parsed.data, audio, durationSeconds) };
};

export type { MediaInfo, ProbeResult };
export default parseProbeOutput;
