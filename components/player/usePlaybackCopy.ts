import { useEffect, useState } from "react";

import type { JobStatus } from "./followJob";

import followJob from "./followJob";

type PlaybackCopy = Readonly<{
  status: JobStatus | null;
  cancel: () => void;
  retry: () => void;
}>;

// Made automatically, with no prompt, whenever the browser can't play the
// original, or in the background when seeking it would be slow
// (DESIGN_SPEC §10). Try again starts a new round.
const usePlaybackCopy = (
  mediaId: string,
  isNeeded: boolean,
  isBackground: boolean,
): PlaybackCopy => {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [round, setRound] = useState(0);
  const copyUrl = `/api/media/${mediaId}/playback-copy`;
  useEffect(() => {
    if (!isNeeded) return;
    const controller = new AbortController();
    const { signal } = controller;
    void followJob({
      startUrl: isBackground ? `${copyUrl}?lane=background` : copyUrl,
      statusUrl: `${copyUrl}/status`,
      signal,
      onStatus: setStatus,
    });
    return () => controller.abort();
  }, [copyUrl, isNeeded, isBackground, round]);
  const cancel = () => {
    void fetch(copyUrl, { method: "DELETE" });
  };
  const retry = () => {
    setStatus(null);
    setRound((count) => count + 1);
  };
  return { status: isNeeded ? status : null, cancel, retry };
};

export type { PlaybackCopy };
export default usePlaybackCopy;
