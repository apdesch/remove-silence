import { errorResponse } from "@/lib/errors";
import storeUpload, { type UploadError } from "@/lib/server/storeUpload";
import withLocalGuard from "@/lib/server/withLocalGuard";

const STATUS_BY_ERROR: Readonly<Record<UploadError, number>> = {
  "too-large": 413,
  "empty": 400,
  "write-failed": 500,
  "unreadable": 415,
  "no-audio": 422,
  "invalid-duration": 422,
  "storage-unsafe": 500
};

const POST = withLocalGuard(async (request) => {
  const result = await storeUpload(request);
  if (result.ok) return Response.json(result.media, { status: 201 });
  return errorResponse(result.error, STATUS_BY_ERROR[result.error]);
});

export { POST };
