import { setTimeout } from "node:timers/promises";

import type { AudioRepair } from "@/lib/media/prepareAudioFilter";

import errorResponse from "@/lib/errors/errorResponse";
import parseByteRange from "@/lib/media/parseByteRange";
import decodeScrubAudio from "@/lib/server/decodeScrubAudio";
import jobQueue from "@/lib/server/jobQueue";
import rangeNotSatisfiable from "@/lib/server/rangeNotSatisfiable";
import readFileSize from "@/lib/server/readFileSize";
import readJobStatus from "@/lib/server/readJobStatus";
import readMedia from "@/lib/server/readMedia";
import scrubJobId from "@/lib/server/scrubJobId";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/scrub">;

type ScrubSource = Readonly<{
  jobId: string;
  sourcePath: string;
  outputPath: string;
  durationSeconds: number;
  audio: AudioRepair;
}>;

const pollMilliseconds = 100;

const findSource = async (id: string): Promise<ScrubSource | null> => {
  const media = await readMedia(id);
  if (!media) return null;
  const { info } = media.record;
  return {
    jobId: scrubJobId(id),
    sourcePath: media.paths.source,
    outputPath: media.paths.scrubAudio,
    durationSeconds: info.durationSeconds,
    audio: info.audio,
  };
};

// Starts the decode, or joins the one already queued or running.
const prepare = async (source: ScrubSource) => {
  const status = await readJobStatus(source.jobId, source.outputPath);
  if (status.state === "done") return status;
  return jobQueue.start({
    id: source.jobId,
    run: (controls) => decodeScrubAudio({ ...source, ...controls }),
  });
};

// The loading bar prepares the audio first, so this waits only when that
// failed or hasn't finished.
const waitUntilPrepared = async (source: ScrubSource, signal: AbortSignal) => {
  let { state } = await prepare(source);
  while ((state === "queued" || state === "running") && !signal.aborted) {
    await setTimeout(pollMilliseconds);
    const status = await readJobStatus(source.jobId, source.outputPath);
    state = status.state;
  }
  return readFileSize(source.outputPath);
};

const streamScrubAudio = (
  request: Request,
  path: string,
  sizeBytes: number,
) => {
  const range = parseByteRange(request.headers.get("range"), sizeBytes);
  if (range.kind === "invalid") return rangeNotSatisfiable(sizeBytes);
  const file = { path, sizeBytes, contentType: "application/octet-stream" };
  return streamFile(file, range, request.signal);
};

// The tape's samples: raw 48 kHz 16-bit stereo, sample n at byte n × 4.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const source = await findSource(id);
  if (!source) return errorResponse("not-found", 404);

  const sizeBytes = await waitUntilPrepared(source, request.signal);
  if (sizeBytes === null) return errorResponse("unexpected", 500);

  return streamScrubAudio(request, source.outputPath, sizeBytes);
});

const POST = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;

  const source = await findSource(id);
  if (!source) return errorResponse("not-found", 404);

  const status = await prepare(source);
  return Response.json(status, { status: 202 });
});

export { GET, POST };
