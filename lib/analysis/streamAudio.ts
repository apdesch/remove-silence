import type { AnalysisRequest } from "./handleAnalysisRequest";

type AudioSource = Readonly<{ mediaId: string; channels: number }>;

// What the page sends to start the worker reading.
type FetchRequest = Readonly<{ type: "fetch"; source: AudioSource }>;

const readFormat = (response: Response) => {
  const sampleRate = Number(response.headers.get("x-sample-rate"));
  const isRate = Number.isSafeInteger(sampleRate) && sampleRate > 0;
  const { ok, body } = response;
  if (!ok || !isRate || !body) throw new Error("pcm-unavailable");
  return { sampleRate, body };
};

// Reads the analysis audio a chunk at a time, each handled before the next
// is read, so a long file never waits in memory whole (three hours of
// stereo is over a gigabyte).
const streamAudio = async (
  { mediaId, channels }: AudioSource,
  handle: (request: AnalysisRequest) => void,
) => {
  const url = `/api/media/${mediaId}/pcm?channels=${channels}`;
  const { sampleRate, body } = readFormat(await fetch(url));
  handle({ type: "start", sampleRate, channels });
  const reader = body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    handle({ type: "chunk", bytes: value });
  }
  handle({ type: "end" });
};

export type { AudioSource, FetchRequest };
export default streamAudio;
