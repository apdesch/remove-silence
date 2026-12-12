import { useEffect, useState } from "react";

import type { RefObject } from "react";

import seekRequestEvent from "./seekRequestEvent";

type MediaRef = RefObject<HTMLMediaElement | null>;

type PosterOptions = Readonly<{
  mediaId: string;
  isVideo: boolean;
  firstRef: MediaRef;
  secondRef: MediaRef;
}>;

type Listened = Readonly<{ video: HTMLMediaElement; type: string }>;

const hidingEvents = ["seeking", seekRequestEvent];

// The video's first frame, shown until the first seek: the app's own seek
// request too, because Safari on iPhone ignores a seek before the video
// has loaded and would keep showing frame 0 with the playhead elsewhere.
const usePosterUntilSeek = (options: PosterOptions) => {
  const { mediaId, isVideo, firstRef, secondRef } = options;
  const [soughtMediaId, setSoughtMediaId] = useState<string | null>(null);
  useEffect(() => {
    const hide = () => setSoughtMediaId(mediaId);
    const videos = [firstRef.current, secondRef.current];
    const pairs = videos.flatMap((video): Listened[] => {
      return video ? hidingEvents.map((type) => ({ video, type })) : [];
    });
    pairs.forEach(({ video, type }) => video.addEventListener(type, hide));
    const stop = ({ video, type }: Listened) => {
      video.removeEventListener(type, hide);
    };
    return () => pairs.forEach(stop);
  }, [mediaId, firstRef, secondRef]);
  const isShown = isVideo && soughtMediaId !== mediaId;
  return isShown ? `/api/media/${mediaId}/poster` : undefined;
};

export default usePosterUntilSeek;
