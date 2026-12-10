import { useEffect, useState } from "react";

import type { JobStatus } from "./followJob";

import followJob from "./followJob";

type PlaybackCopy = Readonly<{
  status: JobStatus | null;
  cancel: () => void;
  retry: () => void;
}>;

// Made automatically, with no prompt, whenever the browser can't play the
// original (DESIGN_SPEC §10). Try again starts a new round.
const usePlaybackCopy = (mediaId: string, isNeeded: boolean): PlaybackCopy => {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [round, setRound] = useState(0);
  const startUrl = `/api/media/${mediaId}/playback-copy`;
  useEffect(() => {
    if (!isNeeded) return;
    const controller = new AbortController();
    const { signal } = controller;
    void followJob({ startUrl, signal, onStatus: setStatus });
    return () => controller.abort();
  }, [startUrl, isNeeded, round]);
  const cancel = () => {
    void fetch(startUrl, { method: "DELETE" });
  };
  const retry = () => {
    setStatus(null);
    setRound((count) => count + 1);
  };
  return { status: isNeeded ? status : null, cancel, retry };
};

export type { PlaybackCopy };
export default usePlaybackCopy;
