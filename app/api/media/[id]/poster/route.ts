import errorResponse from "@/lib/errors/errorResponse";
import cachePoster from "@/lib/server/cachePoster";
import readFileSize from "@/lib/server/readFileSize";
import readMedia from "@/lib/server/readMedia";
import streamFile from "@/lib/server/streamFile";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/poster">;
type PosterPaths = Readonly<{ source: string; poster: string }>;

const preparePoster = async (paths: PosterPaths) => {
  const existing = await readFileSize(paths.poster);
  if (existing !== null) return existing;

  const isCached = await cachePoster(paths.source, paths.poster);
  if (!isCached) return null;

  return readFileSize(paths.poster);
};

// The video's first frame, shown until the browser draws its own: Safari
// on iPhone loads no picture for a paused video until it's played or
// sought. Audio-only files answer 404.
const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const sizeBytes = await preparePoster(media.paths);
  if (sizeBytes === null) return errorResponse("not-found", 404);

  const path = media.paths.poster;
  const file = { path, sizeBytes, contentType: "image/jpeg" };
  return streamFile(file, { kind: "full" }, request.signal);
});

export { GET };
