import runTool from "./runTool";

// The first video track's frames, counted packet by packet: the same
// count the upload's length comes from.
const countVideoPackets = async (path: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0", "-count_packets"],
    ...["-show_entries", "stream=nb_read_packets", "-of", "csv=p=0"],
    `file:${path}`,
  ], { timeoutMs: 120_000, job: "Frame count" });
  if (!result.ok) return null;
  const count = Number(result.stdout.trim());
  return Number.isSafeInteger(count) && count > 0 ? count : null;
};

export default countVideoPackets;
