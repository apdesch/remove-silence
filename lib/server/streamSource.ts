import mimeTypeFor from "@/lib/media/mimeTypeFor";
import type { StreamableRange } from "@/lib/media/parseByteRange";
import type { MediaRecord } from "./readMedia";
import streamFile from "./streamFile";

const streamSource = (
  record: MediaRecord,
  sourcePath: string,
  range: StreamableRange,
) => {
  const { formatName, video } = record.info;
  return streamFile(
    {
      path: sourcePath,
      sizeBytes: record.sizeBytes,
      contentType: mimeTypeFor(formatName, video !== null),
    },
    range,
  );
};

export default streamSource;
