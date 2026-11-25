import errorResponse from "@/lib/errors/errorResponse";
import readCopyStatus from "@/lib/server/readCopyStatus";
import readMedia from "@/lib/server/readMedia";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/playback-copy/status">;

// { state, progress } for the stage to poll while the copy is made.
const GET = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const status = await readCopyStatus(id, media.paths.playbackCopy);
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
});

export { GET };
