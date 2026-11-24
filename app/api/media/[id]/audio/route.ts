import errorResponse from "@/lib/errors/errorResponse";
import parseByteRange from "@/lib/media/parseByteRange";
import rangeNotSatisfiable from "@/lib/server/rangeNotSatisfiable";
import readFileSize from "@/lib/server/readFileSize";
import readMedia from "@/lib/server/readMedia";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/audio">;

// The WAV ffmpeg decoded at upload, so playback uses the same samples as
// detection and export. Range requests keep seeking exact.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  const path = media?.paths.playbackAudio;
  const sizeBytes = path ? await readFileSize(path) : null;
  if (!path || sizeBytes === null) return errorResponse("not-found", 404);

  const range = parseByteRange(request.headers.get("range"), sizeBytes);
  if (range.kind === "invalid") return rangeNotSatisfiable(sizeBytes);

  return streamFile(
    { path, sizeBytes, contentType: "audio/wav" },
    range,
    request.signal,
  );
});

export { GET };
