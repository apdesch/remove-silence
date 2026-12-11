import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Encoding } from "./chooseEncoding";

import movieTimescale from "./movieTimescale";

type ExportCommand = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoding: Encoding;
  // ["-filter_complex", graph], or the form that reads it from a file.
  filterArgs: readonly string[];
  startTimecode: string | null;
  rate: FrameRate;
  sampleRate: number;
  // A picture whose rate varies, with no cuts to even it out.
  keepsFrameTimes: boolean;
}>;

const quickTimeMuxers = new Set(["mov", "mp4", "ipod"]);

const writesTimecode = (encoding: Encoding) => {
  return encoding.muxer === "mov" || encoding.muxer === "mp4";
};

const timescaleArgs = (command: ExportCommand) => {
  if (!quickTimeMuxers.has(command.encoding.muxer)) return [];
  const timescale = movieTimescale(command.rate, command.sampleRate);
  return ["-movie_timescale", String(timescale)];
};

// Without this, ffmpeg moves each frame onto a grid of the rate the file
// claims. MPEG-2 allows only the standard rates, so it stays on the grid.
const frameTimeArgs = ({ keepsFrameTimes, encoding }: ExportCommand) => {
  const isGridOnly = encoding.video?.includes("mpeg2video");
  if (!keepsFrameTimes || isGridOnly) return [];
  return ["-enc_time_base:v", "1:60000"];
};

// The picture's maps and settings: every frame kept as cut (passthrough),
// and the original's start timecode, since a ripple export starts there.
const videoArgs = (command: ExportCommand) => {
  const { encoding, startTimecode } = command;
  if (!encoding.video) return [];
  const hasTimecode = startTimecode !== null && writesTimecode(encoding);
  const timecode = hasTimecode ? ["-timecode", startTimecode] : [];
  return [
    ...["-map", "[v]", ...encoding.video, "-fps_mode", "passthrough"],
    ...frameTimeArgs(command),
    ...timecode,
  ];
};

// The cut file's ffmpeg arguments. Chapters are dropped: their times
// point into the uncut original.
const buildExportArgs = (command: ExportCommand) => {
  const { encoding } = command;
  return [
    ...["-v", "error", "-nostdin", "-nostats", "-progress", "pipe:1"],
    ...["-i", `file:${command.sourcePath}`, ...command.filterArgs],
    ...videoArgs(command),
    ...["-map", "[a]", ...encoding.audio, "-map_chapters", "-1"],
    ...encoding.extra,
    ...timescaleArgs(command),
    ...["-f", encoding.muxer, `file:${command.outputPath}`],
  ];
};

export default buildExportArgs;
