type CopyArgs = Readonly<{
  sourcePath: string;
  outputPath: string;
  encoder: string;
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

// Frame-exact (PLAN §5): passthrough keeps every frame and its timestamp,
// never dropping or duplicating one, and ffmpeg carries the start
// timecode over by default. A keyframe each second keeps seeking quick.
const buildCopyArgs = ({ sourcePath, outputPath, encoder }: CopyArgs) => {
  return [
    ...["-v", "error", "-nostdin", "-nostats", "-progress", "pipe:1"],
    ...["-i", `file:${sourcePath}`, "-map", "0:v:0", "-map", "0:a:0?"],
    ...["-vf", `${scaleFilter},format=yuv420p`, "-fps_mode", "passthrough"],
    ...["-force_key_frames", "expr:gte(t,n_forced)"],
    ...["-c:v", encoder, ...(encoderSettings[encoder] ?? [])],
    ...["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
    ...["-f", "mp4", `file:${outputPath}`],
  ];
};

export default buildCopyArgs;
