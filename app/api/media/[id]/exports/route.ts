import { randomUUID } from "node:crypto";

import errorResponse from "@/lib/errors/errorResponse";
import parseExportRequest from "@/lib/export/parseExportRequest";
import exportJobId from "@/lib/server/exportJobId";
import jobQueue from "@/lib/server/jobQueue";
import makeExport from "@/lib/server/makeExport";
import readMedia from "@/lib/server/readMedia";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/exports">;

const readBody = (request: Request) => request.json().catch(() => null);

// Queues a media export of the kept ranges; answers its id at once. The
// page follows it on …/exports/:exportId/progress.
const POST = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const exportRequest = parseExportRequest(await readBody(request));
  if (!exportRequest) return errorResponse("invalid-export", 400);

  const exportId = randomUUID();
  const status = jobQueue.start({
    id: exportJobId(id, exportId) ?? exportId,
    run: (controls) => makeExport({
      exportId,
      record: media.record,
      sourcePath: media.paths.source,
      exportsDirectory: media.paths.exports,
      request: exportRequest,
    }, controls),
  });
  return Response.json({ exportId, ...status }, { status: 202 });
});

export { POST };
