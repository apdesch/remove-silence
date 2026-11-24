import buildMediaInfo, { type MediaInfo } from "./probe/buildMediaInfo";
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

// ffprobe's JSON to the upload's details, or the reason it can't be used.
// The steps live in ./probe.
const parseProbeOutput = (output: string): ProbeResult => {
  const parsed = probeSchema.safeParse(parseJson(output));
  if (!parsed.success) return fail("unreadable");

  const audio = readAudio(parsed.data.streams);
  if (!audio) return fail("no-audio");

  const durationSeconds = readDuration(parsed.data.format?.duration);
  if (durationSeconds === null) return fail("invalid-duration");

  const info = buildMediaInfo(parsed.data, audio, durationSeconds);
  return { ok: true, info };
};

export type { MediaInfo, ProbeResult };
export default parseProbeOutput;
