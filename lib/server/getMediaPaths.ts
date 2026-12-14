import { join } from "node:path";

import isMediaId from "./isMediaId";
import mediaRoot from "./mediaRoot";

const getMediaPaths = (id: string) => {
  if (!isMediaId(id)) return null;
  const directory = join(mediaRoot, id);
  return {
    directory,
    source: join(directory, "source"),
    metadata: join(directory, "metadata.json"),
    playbackAudio: join(directory, "playback.wav"),
    scrubAudio: join(directory, "scrub.pcm"),
    videoIndex: join(directory, "video-index.bin"),
    keyframeGap: join(directory, "keyframe-gap.json"),
    poster: join(directory, "poster.jpg"),
    playbackCopy: join(directory, "playback.mp4"),
    exports: join(directory, "exports"),
  };
};

export default getMediaPaths;
