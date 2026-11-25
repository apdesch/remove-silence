import type { ProbeStream } from "./probeSchema";

// The first real video stream; cover art is a "video" stream too but is
// marked as an attached picture.
const findVideoStream = (streams: readonly ProbeStream[]) => {
  return streams.find((stream) => {
    const isPicture = stream.disposition?.attached_pic === 1;
    return stream.codec_type === "video" && !isPicture;
  });
};

export default findVideoStream;
