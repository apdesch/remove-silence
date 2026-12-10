import type { MediaInfo, ProbeResult } from "@/lib/media/parseProbeOutput";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

import countShownFrames from "./countShownFrames";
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

// The probe counts packets, and some of a VP8 video's are hidden frames.
const readVp8Length = async (path: string, info: MediaInfo) => {
  if (info.video?.codec !== "vp8") return info;
  const frames = await countShownFrames(path);
  if (frames === null) return info;
  const { numerator, denominator } = info.video.frameRate;
  return { ...info, durationSeconds: (frames * denominator) / numerator };
};

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, {
    timeoutMs: 120_000,
    job: "Probe",
  });
  if (!result.ok) return { ok: false, error: "unreadable" };

  const probe = parseProbeOutput(result.stdout);
  if (!probe.ok) return probe;

  return { ok: true, info: await readVp8Length(absolutePath, probe.info) };
};

export default probeMedia;
