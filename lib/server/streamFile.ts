import { createReadStream } from "node:fs";
import type { StreamableRange } from "@/lib/media/parseByteRange";
import toResponseBody from "./toResponseBody";

type StreamedFile = { path: string; sizeBytes: number; contentType: string };

const toBounds = (range: StreamableRange, size: number) => {
  if (range.kind === "full") return { start: 0, end: size - 1 };

  return { start: range.start, end: range.end };
};

const contentRangeHeader = (
  range: StreamableRange,
  size: number,
): Record<string, string> => {
  if (range.kind === "full") return {};
  return { "Content-Range": `bytes ${range.start}-${range.end}/${size}` };
};

const buildHeaders = (file: StreamedFile, range: StreamableRange) => {
  const { start, end } = toBounds(range, file.sizeBytes);
  return new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    "Content-Length": String(end - start + 1),
    "Content-Type": file.contentType,
    "X-Content-Type-Options": "nosniff",
    ...contentRangeHeader(range, file.sizeBytes),
  });
};

const streamFile = (file: StreamedFile, range: StreamableRange) => {
  const bounds = toBounds(range, file.sizeBytes);
  const stream = createReadStream(file.path, bounds);
  return new Response(toResponseBody(stream), {
    status: range.kind === "partial" ? 206 : 200,
    headers: buildHeaders(file, range),
  });
};

export default streamFile;
