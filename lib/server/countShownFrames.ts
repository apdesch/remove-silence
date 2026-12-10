import runTool from "./runTool";

const probe = async (path: string, args: readonly string[]) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0", ...args],
    ...["-of", "csv=p=0", `file:${path}`],
  ], { timeoutMs: 600_000, job: "Frame count" });
  // MPEG-TS lists its track twice, so only the first line is read.
  return result.ok ? result.stdout.trim().split(/\s/)[0] ?? "" : "";
};

const readCount = (text?: string) => {
  const count = Number(text);
  return Number.isSafeInteger(count) && count > 0 ? count : null;
};

const decodeAndCount = async (path: string) => {
  const entries = ["-show_entries", "stream=nb_read_frames"];
  const args = ["-threads", "0", "-count_frames", ...entries];
  const [count] = (await probe(path, args)).split(",");
  return readCount(count);
};

// The first video track's frames, counted packet by packet. VP8 keeps
// hidden frames in packets of their own, so it's decoded to count the ones
// shown.
const countShownFrames = async (path: string) => {
  const entries = ["-show_entries", "stream=codec_name,nb_read_packets"];
  const text = await probe(path, ["-count_packets", ...entries]);
  const [codec, count] = text.split(",");
  return codec === "vp8" ? decodeAndCount(path) : readCount(count);
};

export default countShownFrames;
