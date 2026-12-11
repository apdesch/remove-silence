import parsePacketEnd from "@/lib/media/probe/parsePacketEnd";

import runTool from "./runTool";

const maxOutputBytes = 128 * 1024 * 1024;

// How long a file runs when it stores no length, as a browser's recording
// doesn't: when the last packet of any track ends, in seconds.
const readPacketEnd = async (path: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-show_entries", "packet=pts_time,duration_time"],
    ...["-of", "compact=p=0", `file:${path}`],
  ], { timeoutMs: 600_000, maxOutputBytes, job: "Length" });
  return result.ok ? parsePacketEnd(result.stdout) : null;
};

export default readPacketEnd;
