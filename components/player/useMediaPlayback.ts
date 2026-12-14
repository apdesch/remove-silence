import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { JobStatus } from "./followJob";
import type { Playability } from "./usePlayability";
import type { PlaybackCopy } from "./usePlaybackCopy";

import useDistantKeyframes from "./useDistantKeyframes";
import useLatch from "./useLatch";
import usePlayability from "./usePlayability";
import usePlaybackCopy from "./usePlaybackCopy";
import usePreparedAudio from "./usePreparedAudio";

// The loading step on screen, or null once the workspace is open.
type Loading = "upload" | "copy" | "audio" | null;

type MediaPlayback = Readonly<{
  isUnplayable: boolean;
  markUnplayable: () => void;
  copy: PlaybackCopy;
  isCopyReady: boolean;
  audioProgress: number;
  loading: Loading;
}>;

const isEnded = (status: JobStatus | null) => {
  const state = status?.state;
  return state === "done" || state === "failed" || state === "canceled";
};

type Progress = Readonly<{
  isUploaded: boolean;
  isStepped: boolean;
  playability: Playability;
  copy: JobStatus | null;
  audio: JobStatus | null;
}>;

// After a stepped upload, the check whether the browser plays the file
// counts as the copy's step, so the viewer never flashes.
const isCopyStep = ({ playability, isStepped, copy }: Progress) => {
  if (playability === "checking") return isStepped;
  return playability === "unplayable" && !isEnded(copy);
};

// A copy or audio that can't be made never blocks the file: the viewer
// offers Try again, and the first scrub prepares the audio itself.
const findLoading = (progress: Progress): Loading => {
  if (!progress.isUploaded) return "upload";
  if (isCopyStep(progress)) return "copy";
  return isEnded(progress.audio) ? null : "audio";
};

const identify = (media: UploadedMedia | null) => {
  return { mediaId: media?.id ?? "", video: media?.info.video ?? null };
};

// The copy a video plays from: made first when the browser can't play the
// original, and in the background when its keyframes are far apart.
const useCopy = (
  mediaId: string,
  isVideo: boolean,
  playability: Playability,
) => {
  const isUnplayable = isVideo && playability === "unplayable";
  const isPlayable = isVideo && playability === "playable";
  const isSlowToSeek = useDistantKeyframes(mediaId, isPlayable);
  const isNeeded = isUnplayable || isSlowToSeek;
  const copy = usePlaybackCopy(mediaId, isNeeded, !isUnplayable);
  return { isUnplayable, copy };
};

// Whether the browser plays the file (null until it's uploaded), the
// playback copy when it can't, and the loading steps before the workspace
// opens. Once it has opened it stays open: Try again, or a late "can't
// play" check, must never close it and lose the edits.
const useMediaPlayback = (
  media: UploadedMedia | null,
  isStepped: boolean,
): MediaPlayback => {
  const isUploaded = media !== null;
  const { mediaId, video } = identify(media);
  const { playability, markUnplayable } = usePlayability(media);
  const { isUnplayable, copy } = useCopy(mediaId, video !== null, playability);
  const isReady = playability === "playable" || isEnded(copy.status);
  const audio = usePreparedAudio(mediaId, isUploaded && isReady);
  const progress = {
    isUploaded,
    isStepped,
    playability,
    audio,
  };
  const loading = findLoading({ ...progress, copy: copy.status });
  const hasOpened = useLatch(loading === null);
  return {
    isUnplayable,
    markUnplayable,
    copy,
    isCopyReady: copy.status?.state === "done",
    audioProgress: audio?.progress ?? 0,
    loading: hasOpened ? null : loading,
  };
};

export type { MediaPlayback };
export default useMediaPlayback;
