import type { ProbeStream } from "@/lib/media/probe/probeSchema";
import type { VideoIndex } from "@/lib/media/videoIndex/encodeVideoIndex";

import findVideoStream from "@/lib/media/probe/findVideoStream";
import parseFrameRate from "@/lib/media/probe/parseFrameRate";
import probeSchema from "@/lib/media/probe/probeSchema";
import avcCodecString from "@/lib/media/videoIndex/avcCodecString";
import parseExtradataHex from "@/lib/media/videoIndex/parseExtradataHex";
import parsePacketLines from "@/lib/media/videoIndex/parsePacketLines";

import runTool from "./runTool";

const timeoutMs = 5 * 60 * 1000;
// A two-hour 60 fps video lists about 430,000 packets, ~15 MB of lines.
const maxOutputBytes = 128 * 1024 * 1024;

const readJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const readVideoStream = async (path: string) => {
  const args = ["-v", "error", "-show_streams", "-show_data", "-of", "json"];
  const result = await runTool("ffprobe", [...args, `file:${path}`], {
    timeoutMs,
    job: "Video index",
  });
  if (!result.ok) return null;
  const parsed = probeSchema.safeParse(readJson(result.stdout));
  if (parsed.success) return findVideoStream(parsed.data.streams);
  console.warn("Video index: ffprobe's stream details can't be read");
  return null;
};

const readPackets = async (path: string, streamIndex: number) => {
  const entries = "packet=pts,dts,size,pos,flags";
  const select = ["-select_streams", String(streamIndex)];
  const args = ["-v", "error", ...select, "-show_entries", entries];
  const output = ["-of", "compact=p=0", `file:${path}`];
  const result = await runTool("ffprobe", [...args, ...output], {
    timeoutMs,
    maxOutputBytes,
    job: "Video packets",
  });
  return result.ok ? parsePacketLines(result.stdout) : null;
};

const describeStream = (stream: ProbeStream) => {
  const description = parseExtradataHex(stream.extradata ?? "");
  const codecName = stream.codec_name ?? "";
  return {
    codec: avcCodecString(codecName, description),
    codecName,
    codedWidth: stream.coded_width ?? stream.width ?? 0,
    codedHeight: stream.coded_height ?? stream.height ?? 0,
    description,
  };
};

// Everything WebCodecs needs to decode the file's own video packets: the
// codec setup and every packet's time, keyframe flag, byte position and
// size, in decode order. Null for audio-only files or streams that can't
// be indexed.
const readVideoIndex = async (path: string): Promise<VideoIndex | null> => {
  const stream = await readVideoStream(path);
  if (!stream || stream.index === undefined) return null;

  const timeBase = parseFrameRate(stream.time_base);
  if (!timeBase) return null;

  const packets = await readPackets(path, stream.index);
  if (!packets) return null;

  return { ...describeStream(stream), timeBase, packets };
};

export default readVideoIndex;
