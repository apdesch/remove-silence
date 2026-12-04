import { useState } from "react";

import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { PlaybackCopy } from "./usePlaybackCopy";

import usePlayability from "./usePlayability";
import usePlaybackCopy from "./usePlaybackCopy";

// True from the first render where value is true, and true after that.
const useLatch = (value: boolean) => {
  const [isLatched, setIsLatched] = useState(value);
  // Set during render, React's pattern for state derived from props: the
  // extra render happens before anything is painted.
  if (value && !isLatched) setIsLatched(true);
  return value || isLatched;
};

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
// never flashes. Once the workspace has opened it stays open: Try again, or
// a late "can't play" check, must never close it and lose the edits.
const useMediaPlayback = (
  media: UploadedMedia,
  isStepped: boolean,
): MediaPlayback => {
  const video = media.info.video;
  const { playability, markUnplayable } = usePlayability(video);
  const isUnplayable = video !== null && playability === "unplayable";
  const copy = usePlaybackCopy(media.id, isUnplayable);
  const isChecking = video !== null && isStepped && playability === "checking";
  const isWaiting = isChecking || (isUnplayable && !isCopyEnded(copy));
  const hasOpened = useLatch(!isWaiting);
  return {
    isUnplayable,
    markUnplayable,
    copy,
    isCopyReady: copy.status?.state === "done",
    isLoading: isWaiting && !hasOpened,
  };
};

export type { MediaPlayback };
export default useMediaPlayback;
