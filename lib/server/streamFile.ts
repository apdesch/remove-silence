import { open } from "node:fs/promises";
import errorResponse from "@/lib/errors/errorResponse";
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

const openFile = async (path: string) => {
  return open(path).catch(() => null);
};

// The file is opened before the response starts: if it was deleted first the
// answer is a clean 404, and once open, a delete can't cut the stream off.
const streamFile = async (file: StreamedFile, range: StreamableRange) => {
  const handle = await openFile(file.path);
  if (!handle) return errorResponse("not-found", 404);

  const stream = handle.createReadStream(toBounds(range, file.sizeBytes));
  // A request the browser abandons (seeking does) never reaches the end, so
  // the file is closed when the stream closes for any reason.
  stream.once("close", () => handle.close().catch(() => undefined));
  return new Response(toResponseBody(stream), {
    status: range.kind === "partial" ? 206 : 200,
    headers: buildHeaders(file, range),
  });
};

export default streamFile;
