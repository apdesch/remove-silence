import mimeTypeFor from "@/lib/media/mimeTypeFor";
import type { MediaRecord } from "./readMedia";
import streamFile, { type StreamableRange } from "./streamFile";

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
