type Container = Readonly<{ extension: string; muxer: string }>;

const muxers: Readonly<Record<string, string>> = {
  mp4: "mp4",
  m4v: "mp4",
  mov: "mov",
  m4a: "ipod",
  mkv: "matroska",
  webm: "webm",
  avi: "avi",
  mxf: "mxf",
  wav: "wav",
  aif: "aiff",
  aiff: "aiff",
  mp3: "mp3",
  ogg: "ogg",
  oga: "ogg",
  opus: "ogg",
  flac: "flac",
  aac: "adts",
};

// The codecs ffmpeg writes into each container. A file's own is missing
// when its name doesn't match its contents, or when it comes out as H.264
// or AAC instead.
const heldCodecs: Readonly<Record<string, string>> = {
  mp4: "h264 hevc vp9 av1 mpeg2video mpeg4 mjpeg "
    + "aac mp3 opus vorbis flac alac ac3 pcm",
  mov: "h264 hevc mpeg2video mpeg4 mjpeg prores dnxhd "
    + "aac mp3 vorbis alac ac3 pcm",
  avi: "h264 hevc vp8 vp9 mpeg2video mpeg4 mjpeg prores dnxhd "
    + "aac mp3 vorbis flac ac3 pcm",
  mxf: "h264 mpeg2video prores dnxhd pcm",
  webm: "vp8 vp9 av1 opus vorbis",
  ipod: "aac alac ac3",
  wav: "aac mp3 vorbis flac ac3 pcm",
  aiff: "pcm",
  mp3: "mp3",
  ogg: "opus vorbis flac",
  flac: "flac",
  adts: "aac",
};

const isHeld = (muxer: string, codec: string) => {
  const held = heldCodecs[muxer];
  if (held === undefined) return true;
  const family = codec.startsWith("pcm_") ? "pcm" : codec;
  return held.split(" ").includes(family);
};

// Matroska holds any codec, so an unusual file still exports.
const fallback: Container = { extension: "mkv", muxer: "matroska" };

// The container Same as source writes: the file's own when it holds both
// codecs, else Matroska.
const chooseContainer = (
  fileName: string,
  codecs: readonly string[],
): Container => {
  const extension = fileName.split(".").at(-1)?.toLowerCase() ?? "";
  const muxer = fileName.includes(".") ? muxers[extension] : undefined;
  if (!muxer) return fallback;
  const holdsAll = codecs.every((codec) => isHeld(muxer, codec));
  return holdsAll ? { extension, muxer } : fallback;
};

export default chooseContainer;
