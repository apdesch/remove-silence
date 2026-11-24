import errorResponse from "@/lib/errors/errorResponse";
import parseByteRange from "@/lib/media/parseByteRange";
import decodeScrubAudio from "@/lib/server/decodeScrubAudio";
import rangeNotSatisfiable from "@/lib/server/rangeNotSatisfiable";
import readFileSize from "@/lib/server/readFileSize";
import readMedia from "@/lib/server/readMedia";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/scrub">;
type ScrubPaths = Readonly<{ source: string; scrubAudio: string }>;

const prepareScrubAudio = async (paths: ScrubPaths) => {
  const existing = await readFileSize(paths.scrubAudio);
  if (existing !== null) return existing;

  const isDecoded = await decodeScrubAudio(paths.source, paths.scrubAudio);
  if (!isDecoded) return null;

  return readFileSize(paths.scrubAudio);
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
// The first request decodes them, so it can take a few seconds.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const sizeBytes = await prepareScrubAudio(media.paths);
  if (sizeBytes === null) return errorResponse("unexpected", 500);

  return streamScrubAudio(request, media.paths.scrubAudio, sizeBytes);
});

export { GET };
