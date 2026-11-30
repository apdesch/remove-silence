import type { UploadedMedia } from "@/lib/media/uploadMedia";
import usePlaybackCopy, { type PlaybackCopy } from "./usePlaybackCopy";
import usePlayability from "./usePlayability";

type MediaPlayback = Readonly<{
  isUnplayable: boolean;
  markUnplayable: () => void;
  copy: PlaybackCopy;
  isCopyReady: boolean;
  isLoading: boolean;
}>;

const isCopyEnded = (copy: PlaybackCopy) => {
  const state = copy.status?.state;
  return state === "done" || state === "failed" || state === "canceled";
};

// Whether the browser plays the file, and the playback copy when it can't.
// A copy still running keeps the loading notice up (isLoading); one that
// failed or was canceled opens the workspace, where Try again lives. After
// a stepped upload, the check itself also counts as loading, so the viewer
// never flashes.
const useMediaPlayback = (
  media: UploadedMedia,
  isStepped: boolean,
): MediaPlayback => {
  const video = media.info.video;
  const { playability, markUnplayable } = usePlayability(video);
  const isUnplayable = video !== null && playability === "unplayable";
  const copy = usePlaybackCopy(media.id, isUnplayable);
  const isChecking = video !== null && isStepped && playability === "checking";
  return {
    isUnplayable,
    markUnplayable,
    copy,
    isCopyReady: copy.status?.state === "done",
    isLoading: isChecking || (isUnplayable && !isCopyEnded(copy)),
  };
};

export type { MediaPlayback };
export default useMediaPlayback;
