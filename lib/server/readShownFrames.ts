import parseShownFrames from "@/lib/media/probe/parseShownFrames";

import runTool from "./runTool";

// A two-hour 60 fps video lists about 430,000 packets, ~15 MB of lines.
const maxOutputBytes = 128 * 1024 * 1024;

// V skips cover art.
const list = async (path: string, args: readonly string[]) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "V:0", ...args],
    ...["-of", "compact=p=0", `file:${path}`],
  ], { timeoutMs: 600_000, maxOutputBytes, job: "Frame count" });
  return result.ok ? result.stdout : "";
};

// VP8 keeps hidden frames in packets of their own that nothing marks, so
// its shown frames are listed by decoding them.
const listFrames = async (path: string) => {
  const entries = "packet=pts_time,flags:stream=codec_name";
  const packets = await list(path, ["-show_entries", entries]);
  const isVp8 = /^codec_name=vp8$/m.test(packets);
  if (!isVp8) return packets;
  return list(path, ["-threads", "0", "-show_entries", "frame=pts_time"]);
};

// The first video track's frames, counted packet by packet, and when the
// first is shown. Null without a video track.
const readShownFrames = async (path: string) => {
  return parseShownFrames(await listFrames(path));
};

export default readShownFrames;
