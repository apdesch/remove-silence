import runTool from "./runTool";

// Far enough to pass the packets a trimmed clip hides before its start.
const packetLimit = 2000;

// When the first decoded sample plays, in seconds. Read from a decoded
// frame, since the track's own start time still counts the encoder's
// padding that decoding drops.
const readAudioStart = async (path: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "a:0"],
    ...["-read_intervals", `%+#${packetLimit}`],
    ...["-show_entries", "frame=pts_time", "-of", "csv=p=0"],
    `file:${path}`,
  ], { timeoutMs: 120_000, job: "Audio start" });
  const time = result.ok ? /^-?\d+\.\d+/.exec(result.stdout)?.[0] : undefined;
  return time === undefined ? null : Number(time);
};

export default readAudioStart;
