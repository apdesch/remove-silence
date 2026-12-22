import type { UploadError } from "@/lib/server/storeUpload";

import errorResponse from "@/lib/errors/errorResponse";
import storeUpload from "@/lib/server/storeUpload";
import withLocalGuard from "@/lib/server/withLocalGuard";

const statusByError: Readonly<Record<UploadError, number>> = {
  "too-large": 413,
  "empty": 400,
  "write-failed": 500,
  "disk-full": 507,
  "unreadable": 415,
  "no-audio": 422,
  "invalid-duration": 422,
  "storage-unsafe": 500,
  "canceled": 499,
};

const POST = withLocalGuard(async (request) => {
  const result = await storeUpload(request);
  if (result.ok) return Response.json(result.media, { status: 201 });
  return errorResponse(result.error, statusByError[result.error]);
});

export { POST };
