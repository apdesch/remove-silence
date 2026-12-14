import errorResponse from "@/lib/errors/errorResponse";
import parseByteRange from "@/lib/media/parseByteRange";
import backgroundQueue from "@/lib/server/backgroundQueue";
import isMediaId from "@/lib/server/isMediaId";
import jobQueue from "@/lib/server/jobQueue";
import rangeNotSatisfiable from "@/lib/server/rangeNotSatisfiable";
import readMedia from "@/lib/server/readMedia";
import removeMedia from "@/lib/server/removeMedia";
import streamSource from "@/lib/server/streamSource";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]">;

const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const { record, paths } = media;
  const range = parseByteRange(request.headers.get("range"), record.sizeBytes);
  if (range.kind === "invalid") return rangeNotSatisfiable(record.sizeBytes);

  const { signal } = request;
  return streamSource(record, paths.source, { range, signal });
});

const DELETE = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;
  if (!isMediaId(id)) return errorResponse("not-found", 404);

  jobQueue.removeAll(`${id}:`);
  backgroundQueue.removeAll(`${id}:`);
  await removeMedia(id);

  return new Response(null, { status: 204 });
});

export { DELETE, GET };
