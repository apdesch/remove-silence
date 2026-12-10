import errorResponse from "@/lib/errors/errorResponse";
import readJobStatus from "@/lib/server/readJobStatus";
import readMedia from "@/lib/server/readMedia";
import scrubJobId from "@/lib/server/scrubJobId";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/scrub/status">;

// { state, progress } for the loading bar to poll while it's prepared.
const GET = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const status = await readJobStatus(scrubJobId(id), media.paths.scrubAudio);
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
});

export { GET };
