import { join } from "node:path";
import mediaRoot from "./mediaRoot";
import isMediaId from "./isMediaId";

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
    playbackCopy: join(directory, "playback.mp4"),
    exports: join(directory, "exports"),
  };
};

export default getMediaPaths;
