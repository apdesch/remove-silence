import { useEffect, useState, type RefObject } from "react";
import type { ReverseIndex } from "@/lib/reverse/decodeVideoIndex";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { TapeClock } from "./createTapeClock";
import fetchReverseIndex from "./fetchReverseIndex";
import useDecodedVideo from "./useDecodedVideo";
import useSteppedVideo from "./useSteppedVideo";

type ReverseVideo = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  clock: TapeClock;
  mediaId: string;
  rate: FrameRate;
  hasVideo: boolean;
}>;

// The index is fetched the first time the tape plays, not when the file
// opens: building it runs ffprobe over the whole file.
const useReverseIndex = (setup: ReverseVideo) => {
  const { clock, mediaId, hasVideo } = setup;
  const [index, setIndex] = useState<ReverseIndex | null>(null);
  useEffect(() => {
    if (!hasVideo) return;
    let isAsked = false;
    return clock.subscribe(() => {
      if (isAsked || clock.read() === null) return;
      isAsked = true;
      void fetchReverseIndex(mediaId).then(setIndex);
    });
  }, [clock, mediaId, hasVideo]);
  return index;
};

// The picture during reverse: WebCodecs pictures on a canvas when this
// browser can decode the file, otherwise (and until the index arrives, or
// for the rest of the session after a decode fails) stepping the element.
const useReverseVideo = (setup: ReverseVideo) => {
  const index = useReverseIndex(setup);
  const [hasFailed, setHasFailed] = useState(false);
  const decodable = hasFailed ? null : index;
  useSteppedVideo(setup.mediaRef, setup.clock, decodable === null);
  useDecodedVideo({
    canvasRef: setup.canvasRef,
    clock: setup.clock,
    index: decodable,
    mediaId: setup.mediaId,
    rate: setup.rate,
    onFailure: () => setHasFailed(true),
  });
};

export default useReverseVideo;
