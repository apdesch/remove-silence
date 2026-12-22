import errorResponse from "@/lib/errors/errorResponse";
import parseByteRange from "@/lib/media/parseByteRange";
import backgroundQueue from "@/lib/server/backgroundQueue";
import copyJobId from "@/lib/server/copyJobId";
import jobQueue from "@/lib/server/jobQueue";
import makePlaybackCopy from "@/lib/server/makePlaybackCopy";
import rangeNotSatisfiable from "@/lib/server/rangeNotSatisfiable";
import readFileSize from "@/lib/server/readFileSize";
import readJobStatus from "@/lib/server/readJobStatus";
import readMedia from "@/lib/server/readMedia";
import startInLane from "@/lib/server/startInLane";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/playback-copy">;

const streamCopy = (request: Request, path: string, sizeBytes: number) => {
  const range = parseByteRange(request.headers.get("range"), sizeBytes);
  if (range.kind === "invalid") return rangeNotSatisfiable(sizeBytes);
  const file = { path, sizeBytes, contentType: "video/mp4" };
  return streamFile(file, range, request.signal);
};

// The finished copy, for the video element; 404 until it's made.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const sizeBytes = await readFileSize(media.paths.playbackCopy);
  if (sizeBytes === null) return errorResponse("not-found", 404);

  return streamCopy(request, media.paths.playbackCopy, sizeBytes);
});

// Starts the copy, or joins the one queued or running in either lane.
// ?lane=background is for a copy that only makes seeking quicker: it runs
// in its own lane at low priority, so it never holds up an export.
const POST = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const { paths, record } = media;
  const status = await readJobStatus(copyJobId(id), paths.playbackCopy);
  if (status.state === "done") return Response.json(status);

  const lane = new URL(request.url).searchParams.get("lane");
  const isBackground = lane === "background";
  const queue = isBackground ? backgroundQueue : jobQueue;
  const started = startInLane(queue, {
    id: copyJobId(id),
    run: (controls) => makePlaybackCopy({
      ...controls,
      sourcePath: paths.source,
      outputPath: paths.playbackCopy,
      audio: record.info.audio,
      isBackground,
    }),
  });
  return Response.json(started, { status: 202 });
});

const DELETE = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;
  jobQueue.cancel(copyJobId(id));
  backgroundQueue.cancel(copyJobId(id));
  return new Response(null, { status: 204 });
});

export { DELETE, GET, POST };
