import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import type { ByteRange } from "@/lib/media/byteRange";
import mimeTypeFor from "@/lib/media/mimeType";
import type { MediaRecord } from "./readMedia";

type StreamableRange = Exclude<ByteRange, { kind: "invalid" }>;

const toBounds = (range: StreamableRange, size: number) => {
  if (range.kind === "full") {
    return {
      start: 0,
      end: size - 1
    };
  }
  return {
    start: range.start,
    end: range.end
  };
};

const contentRangeHeader = (
  range: StreamableRange,
  size: number
): Record<string, string> => {
  if (range.kind === "full") return {};
  return { "Content-Range": `bytes ${range.start}-${range.end}/${size}` };
};

const buildHeaders = (record: MediaRecord, range: StreamableRange) => {
  const { start, end } = toBounds(range, record.sizeBytes);
  const { formatName, video } = record.info;
  return new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    "Content-Length": String(end - start + 1),
    "Content-Type": mimeTypeFor(formatName, video !== null),
    "X-Content-Type-Options": "nosniff",
    ...contentRangeHeader(range, record.sizeBytes)
  });
};

const streamSource = (
  record: MediaRecord,
  sourcePath: string,
  range: StreamableRange
) => {
  const bounds = toBounds(range, record.sizeBytes);
  const file = createReadStream(sourcePath, bounds);
  const body = Readable.toWeb(file) as ReadableStream<Uint8Array>;
  return new Response(body, {
    status: range.kind === "partial" ? 206 : 200,
    headers: buildHeaders(record, range)
  });
};

const rangeNotSatisfiable = (sizeBytes: number) => {
  const headers = { "Content-Range": `bytes */${sizeBytes}` };
  return new Response(null, {
    status: 416,
    headers
  });
};

export { rangeNotSatisfiable, streamSource };
