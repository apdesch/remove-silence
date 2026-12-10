import type { ProbeResult } from "@/lib/media/parseProbeOutput";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

import readAudioStart from "./readAudioStart";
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
  return {
    frameCount: frames?.count ?? null,
    videoStart: frames?.startSeconds ?? null,
    audioStart,
  };
};

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, {
    timeoutMs: 120_000,
    job: "Probe",
  });
  if (!result.ok) return { ok: false, error: "unreadable" };

  return parseProbeOutput(result.stdout, await readTiming(absolutePath));
};

export default probeMedia;
