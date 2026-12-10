import errorResponse from "@/lib/errors/errorResponse";
import readMedia from "@/lib/server/readMedia";
import streamPcm from "@/lib/server/streamPcm";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/pcm">;

const GET = withLocalGuard<Context>(async (request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const asked = new URL(request.url).searchParams.get("channels");
  const channels = asked === "2" ? 2 : 1;
  return streamPcm({
    sourcePath: media.paths.source,
    signal: request.signal,
    channels,
    audioOffset: media.record.info.audio.offsetSamples,
  });
});

export { GET };
