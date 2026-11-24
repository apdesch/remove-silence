import mimeTypeFor from "@/lib/media/mimeTypeFor";
import type { StreamableRange } from "@/lib/media/parseByteRange";
import type { MediaRecord } from "./readMedia";
import streamFile from "./streamFile";

type SourceRequest = Readonly<{
  range: StreamableRange;
  signal: AbortSignal;
}>;

// The original upload, with the content type its container and tracks call
// for.
const streamSource = (
  record: MediaRecord,
  sourcePath: string,
  request: SourceRequest,
) => {
  const { range, signal } = request;
  const { formatName, video } = record.info;
  return streamFile(
    {
      path: sourcePath,
      sizeBytes: record.sizeBytes,
      contentType: mimeTypeFor(formatName, video !== null),
    },
    range,
    signal,
  );
};

export default streamSource;
