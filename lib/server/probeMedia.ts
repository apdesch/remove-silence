import parseProbeOutput, { type ProbeResult } from "@/lib/media/probe";
import runTool from "./runTool";

const PROBE_ARGS = [
  "-v",
  "error",
  "-print_format",
  "json",
  "-show_format",
  "-show_streams"
];

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...PROBE_ARGS, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, { timeoutMs: 30_000 });
  if (!result.ok) {
    return {
      ok: false,
      error: "unreadable"
    };
  }
  return parseProbeOutput(result.stdout);
};

export default probeMedia;
