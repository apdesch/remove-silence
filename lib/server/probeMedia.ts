import type { MediaInfo, ProbeResult } from "@/lib/media/parseProbeOutput";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

import findInvalidSamples from "./findInvalidSamples";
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

// Only these store samples as floats, which can be NaN or infinite.
const storesFloats = (codec: string) => {
  return codec.startsWith("pcm_f") || codec === "wavpack";
};

const checkSamples = async (path: string, info: MediaInfo) => {
  if (!storesFloats(info.audio.codec)) return info;
  const hasInvalidSamples = await findInvalidSamples(path);
  return { ...info, audio: { ...info.audio, hasInvalidSamples } };
};

const readDetails = async (path: string, output: string) => {
  const timing = await readTiming(path);
  const probe = parseProbeOutput(output, timing);
  if (probe.ok || probe.error !== "invalid-duration") return probe;

  const endSeconds = await readPacketEnd(path);
  return parseProbeOutput(output, { ...timing, endSeconds });
};

const probeMedia = async (absolutePath: string): Promise<ProbeResult> => {
  const args = [...probeArgs, `file:${absolutePath}`];
  const result = await runTool("ffprobe", args, {
    timeoutMs: 120_000,
    job: "Probe",
  });
  if (!result.ok) return { ok: false, error: "unreadable" };

  const probe = await readDetails(absolutePath, result.stdout);
  if (!probe.ok) return probe;

  return { ok: true, info: await checkSamples(absolutePath, probe.info) };
};

export default probeMedia;
