import { createReadStream, open } from "node:fs";
import { promisify } from "node:util";

import type { StreamableRange } from "@/lib/media/parseByteRange";

import errorResponse from "@/lib/errors/errorResponse";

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

// A plain descriptor rather than a FileHandle: the stream owns it and closes
// it (autoClose), and Node never has to close it on garbage collection.
const openFile = async (path: string) => {
  return promisify(open)(path, "r").catch(() => null);
};

// The file is opened before the response starts: if it was deleted first the
// answer is a clean 404, and once open, a delete can't cut the stream off.
const streamFile = async (
  file: StreamedFile,
  range: StreamableRange,
  signal: AbortSignal,
) => {
  const descriptor = await openFile(file.path);
  if (descriptor === null) return errorResponse("not-found", 404);

  const bounds = toBounds(range, file.sizeBytes);
  const stream = createReadStream("", { fd: descriptor, ...bounds });
  // A request the browser abandons (seeking does) may never be read to the
  // end: the abort ends the stream, which closes the file.
  signal.addEventListener("abort", () => stream.destroy(), { once: true });
  return new Response(toResponseBody(stream), {
    status: range.kind === "partial" ? 206 : 200,
    headers: buildHeaders(file, range),
  });
};

export default streamFile;
