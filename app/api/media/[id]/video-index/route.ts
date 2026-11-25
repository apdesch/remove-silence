import errorResponse from "@/lib/errors/errorResponse";
import cacheVideoIndex from "@/lib/server/cacheVideoIndex";
import readFileSize from "@/lib/server/readFileSize";
import readMedia from "@/lib/server/readMedia";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/video-index">;
type IndexPaths = Readonly<{ source: string; videoIndex: string }>;

const prepareVideoIndex = async (paths: IndexPaths) => {
  const existing = await readFileSize(paths.videoIndex);
  if (existing !== null) return existing;

  const isCached = await cacheVideoIndex(paths.source, paths.videoIndex);
  if (!isCached) return null;

  return readFileSize(paths.videoIndex);
};

// The video's packet index for WebCodecs reverse video (layout in
// encodeVideoIndex). Audio-only files and streams that can't be indexed
// answer 404, and the browser falls back to stepping the element.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const sizeBytes = await prepareVideoIndex(media.paths);
  if (sizeBytes === null) return errorResponse("not-found", 404);

  const path = media.paths.videoIndex;
  const file = { path, sizeBytes, contentType: "application/octet-stream" };
  return streamFile(file, { kind: "full" }, request.signal);
});

export { GET };
