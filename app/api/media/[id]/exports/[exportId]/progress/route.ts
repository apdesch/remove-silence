import errorResponse from "@/lib/errors/errorResponse";
import exportJobId from "@/lib/server/exportJobId";
import jobQueue from "@/lib/server/jobQueue";
import readMedia from "@/lib/server/readMedia";
import streamJobProgress from "@/lib/server/streamJobProgress";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/exports/[exportId]/progress">;

const headers = {
  "Content-Type": "application/x-ndjson",
  "Cache-Control": "no-store",
};

// Streams the export's { state, progress } until it ends. Closing the page
// drops this request, which cancels the export.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id, exportId } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const jobId = exportJobId(id, exportId);
  if (!jobId || !jobQueue.status(jobId)) return errorResponse("not-found", 404);

  const body = streamJobProgress(jobId, request.signal);
  return new Response(body, { headers });
});

export { GET };
