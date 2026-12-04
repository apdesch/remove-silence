import type { UploadedVideo } from "@/lib/media/uploadMedia";

import toDecodingQuery from "@/lib/media/playback/toDecodingQuery";

// MediaCapabilities wants a bitrate, but only uses it to judge smoothness,
// not support; a typical camera rate keeps the answer about the codec.
const typicalBitrate = 20_000_000;

const askMediaCapabilities = async (
  video: UploadedVideo,
  contentType: string,
) => {
  const { numerator, denominator } = video.frameRate;
  const result = await navigator.mediaCapabilities.decodingInfo({
    type: "file",
    video: {
      contentType,
      width: video.width,
      height: video.height,
      bitrate: typicalBitrate,
      framerate: numerator / denominator,
    },
  });
  return result.supported;
};

const askCanPlayType = (contentType: string) => {
  return document.createElement("video").canPlayType(contentType) !== "";
};

// Whether this browser can show the upload's picture. Older browsers
// without MediaCapabilities, or ones that refuse the query, fall back to
// canPlayType.
const canBrowserPlay = async (video: UploadedVideo) => {
  const contentType = toDecodingQuery(video);
  if (!contentType) return false;
  if (!("mediaCapabilities" in navigator)) return askCanPlayType(contentType);
  try {
    return await askMediaCapabilities(video, contentType);
  } catch {
    return askCanPlayType(contentType);
  }
};

export default canBrowserPlay;
