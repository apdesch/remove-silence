import parseProbeOutput, {
  type ProbeResult,
} from "@/lib/media/parseProbeOutput";
import runTool from "./runTool";

const probeArgs = [
  "-v",
  "error",
  "-print_format",
  "json",
  "-show_format",
  "-show_streams",
];

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, { timeoutMs: 30_000 });
  if (!result.ok) return { ok: false, error: "unreadable" };

  return parseProbeOutput(result.stdout);
};

export default probeMedia;
