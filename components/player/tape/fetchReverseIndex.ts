import type { ReverseIndex } from "@/lib/reverse/decodeVideoIndex";

import decodeVideoIndex from "@/lib/reverse/decodeVideoIndex";

const isSupported = async (index: ReverseIndex) => {
  const checking = VideoDecoder.isConfigSupported(index.setup);
  const support = await checking.catch(() => null);
  return support?.supported === true;
};

// Null whenever WebCodecs can't take this file: no VideoDecoder (older
// Safari, some embedded browsers), no index (audio only, no byte
// positions), or a codec this browser won't decode. Reverse video then
// steps the media element instead.
const fetchReverseIndex = async (
  mediaId: string,
): Promise<ReverseIndex | null> => {
  if (typeof VideoDecoder === "undefined") return null;

  const url = `/api/media/${mediaId}/video-index`;
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) return null;

  const index = decodeVideoIndex(await response.arrayBuffer());
  if (!index) return null;

  return (await isSupported(index)) ? index : null;
};

export default fetchReverseIndex;
