import type { ProbeResult } from "@/lib/media/parseProbeOutput";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

import runTool from "./runTool";

const probeArgs = [
  "-v",
  "error",
  "-print_format",
  "json",
  "-show_format",
  "-show_streams",
  "-count_packets",
];

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, {
    timeoutMs: 120_000,
    job: "Probe",
  });
  if (!result.ok) return { ok: false, error: "unreadable" };

  return parseProbeOutput(result.stdout);
};

export default probeMedia;
