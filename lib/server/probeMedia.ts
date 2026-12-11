import type { ProbeResult } from "@/lib/media/parseProbeOutput";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

import readAudioStart from "./readAudioStart";
import readPacketEnd from "./readPacketEnd";
import readShownFrames from "./readShownFrames";
import runTool from "./runTool";

const probeArgs = [
  "-v",
  "error",
  "-print_format",
  "json",
  "-show_format",
  "-show_streams",
];

const readTiming = async (path: string) => {
  const [frames, audioStart] = await Promise.all([
    readShownFrames(path),
    readAudioStart(path),
  ]);
  const times = frames?.times ?? [];
  return {
    frameCount: frames?.count ?? null,
    // Times for only some of the frames would look like a varying rate.
    frameTimes: times.length === frames?.count ? times : [],
    videoStart: times[0] ?? null,
    audioStart,
    endSeconds: null,
  };
};

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, {
    timeoutMs: 120_000,
    job: "Probe",
  });
  if (!result.ok) return { ok: false, error: "unreadable" };

  const timing = await readTiming(absolutePath);
  const probe = parseProbeOutput(result.stdout, timing);
  if (probe.ok || probe.error !== "invalid-duration") return probe;

  const endSeconds = await readPacketEnd(absolutePath);
  return parseProbeOutput(result.stdout, { ...timing, endSeconds });
};

export default probeMedia;
