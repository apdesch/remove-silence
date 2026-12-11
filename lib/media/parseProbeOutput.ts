import type { MediaInfo } from "./probe/buildMediaInfo";
import type { TrackTiming } from "./probe/readAudioOffset";

import buildMediaInfo from "./probe/buildMediaInfo";
import probeSchema from "./probe/probeSchema";
import readAudio from "./probe/readAudio";
import readDuration from "./probe/readDuration";

type ProbeError = "unreadable" | "no-audio" | "invalid-duration";

type ProbeResult =
  | Readonly<{ ok: true; info: MediaInfo }>
  | Readonly<{ ok: false; error: ProbeError }>;

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const fail = (error: ProbeError): ProbeResult => {
  return { ok: false, error };
};

const parseProbeOutput = (
  output: string,
  timing: TrackTiming,
): ProbeResult => {
  const parsed = probeSchema.safeParse(parseJson(output));
  if (!parsed.success) return fail("unreadable");

  const audio = readAudio(parsed.data.streams);
  if (!audio) return fail("no-audio");

  const stored = readDuration(parsed.data.format?.duration);
  const durationSeconds = stored ?? timing.endSeconds;
  if (durationSeconds === null) return fail("invalid-duration");

  const probe = { data: parsed.data, audio, timing };
  return { ok: true, info: buildMediaInfo(probe, durationSeconds) };
};

export type { MediaInfo, ProbeResult };
export default parseProbeOutput;
