import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import prepareAudioFilter from "@/lib/media/prepareAudioFilter";

type CopyArgs = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoder: string;
  audio: AudioRepair;
}>;

const encoderSettings: Readonly<Record<string, readonly string[]>> = {
  "libx264": ["-preset", "veryfast", "-crf", "20"],
  // A forced keyframe must be an IDR frame, or the browser can't seek to it.
  "h264_nvenc": ["-preset", "p4", "-cq", "23", "-forced-idr", "1"],
  "h264_videotoolbox": ["-q:v", "65"],
};

// At most 1920×1080, never upscaled, with even sides as H.264 4:2:0 needs.
const scaleFilter = [
  "scale='min(1920,iw)':'min(1080,ih)'",
  "force_original_aspect_ratio=decrease",
  "force_divisible_by=2",
].join(":");

// Without a time base of its own, ffmpeg moves each frame onto a grid of
// the rate the file claims. This one holds every standard rate exactly,
// and WebM's milliseconds. NVENC's B-frames lose their times when the
// rate varies, so there are none.
const exactTimes = ["-enc_time_base", "1:120000", "-bf", "0"];

const startAtZero = "asetpts=PTS-STARTPTS";

// Frame-exact (PLAN §5): passthrough keeps every frame and its timestamp,
// never dropping or duplicating one, and ffmpeg carries the start
// timecode over by default. Both tracks start at 0, so every browser
// plays them in step. A keyframe each second keeps seeking quick.
const buildCopyArgs = (copy: CopyArgs) => {
  const { sourcePath, outputPath, encoder } = copy;
  const picture = `${scaleFilter},format=yuv420p,setpts=PTS-STARTPTS`;
  const sound = prepareAudioFilter(copy.audio) ?? startAtZero;
  return [
    ...["-v", "error", "-nostdin", "-nostats", "-progress", "pipe:1"],
    ...["-i", `file:${sourcePath}`, "-map", "0:v:0", "-map", "0:a:0?"],
    ...["-vf", picture, "-fps_mode", "passthrough", "-af", sound],
    ...["-force_key_frames", "expr:gte(t,n_forced)"],
    ...["-c:v", encoder, ...(encoderSettings[encoder] ?? []), ...exactTimes],
    ...["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
    ...["-f", "mp4", `file:${outputPath}`],
  ];
};

export default buildCopyArgs;
