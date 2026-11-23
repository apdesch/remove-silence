import errorResponse from "@/lib/errors/errorResponse";
import readMedia from "@/lib/server/readMedia";
import streamPcm from "@/lib/server/streamPcm";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/pcm">;

const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  return streamPcm(media.paths.source, request.signal);
});

export { GET };
