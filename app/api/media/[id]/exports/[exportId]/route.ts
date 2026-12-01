import errorResponse from "@/lib/errors/errorResponse";
import attachmentDisposition from "@/lib/server/attachmentDisposition";
import exportJobId from "@/lib/server/exportJobId";
import isMediaId from "@/lib/server/isMediaId";
import jobQueue from "@/lib/server/jobQueue";
import readExportDetails from "@/lib/server/readExportDetails";
import readFileSize from "@/lib/server/readFileSize";
import readMedia from "@/lib/server/readMedia";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/exports/[exportId]">;

const readExport = async (directory: string, exportId: string) => {
  if (!isMediaId(exportId)) return null;
  const details = await readExportDetails(directory, exportId);
  if (!details) return null;
  const sizeBytes = await readFileSize(details.path);
  return sizeBytes === null ? null : { ...details, sizeBytes };
};

type FoundExport = Readonly<{
  path: string;
  fileName: string;
  sizeBytes: number;
}>;

const download = async (found: FoundExport, signal: AbortSignal) => {
  const file = {
    path: found.path,
    sizeBytes: found.sizeBytes,
    contentType: "application/octet-stream",
  };
  const response = await streamFile(file, { kind: "full" }, signal);
  const disposition = attachmentDisposition(found.fileName);
  response.headers.set("Content-Disposition", disposition);
  return response;
};

// The finished export, saved under its download name ("interview-cut.mp4").
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id, exportId } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const found = await readExport(media.paths.exports, exportId);
  if (!found) return errorResponse("not-found", 404);

  return download(found, request.signal);
});

// Cancels only an export of this upload: the job id carries both ids.
const DELETE = withLocalGuard<Context>(async (_request, context) => {
  const { id, exportId } = await context.params;
  const jobId = exportJobId(id, exportId);
  if (!jobId) return errorResponse("not-found", 404);
  jobQueue.cancel(jobId);
  return new Response(null, { status: 204 });
});

export { DELETE, GET };
