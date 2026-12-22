import errorResponse from "@/lib/errors/errorResponse";
import readKeyframeGap from "@/lib/server/readKeyframeGap";
import readMedia from "@/lib/server/readMedia";
import withLocalGuard from "@/lib/server/withLocalGuard";

type Context = RouteContext<"/api/media/[id]/keyframe-gap">;

// { seconds }: the most video a seek may have to decode, for deciding
// whether the file plays from a playback copy. Null for audio.
const GET = withLocalGuard<Context>(async (_request, context) => {
  const { id } = await context.params;

  const media = await readMedia(id);
  if (!media) return errorResponse("not-found", 404);

  const { paths, record } = media;
  const gap = record.info.video
    ? await readKeyframeGap(paths.source, paths.keyframeGap)
    : { seconds: null };
  if (!gap) return errorResponse("not-found", 404);

  return Response.json(gap);
});

export { GET };
