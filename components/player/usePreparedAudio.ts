import { useEffect, useState } from "react";

import type { JobStatus } from "./followJob";

import followJob from "./followJob";

// Decodes the audio that scrubbing and reverse play, on the loading bar,
// so the first drag or J doesn't wait for it. Null until it's started.
const usePreparedAudio = (mediaId: string, isNext: boolean) => {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const startUrl = `/api/media/${mediaId}/scrub`;
  useEffect(() => {
    if (!isNext) return;
    const controller = new AbortController();
    const { signal } = controller;
    void followJob({ startUrl, signal, onStatus: setStatus });
    return () => controller.abort();
  }, [startUrl, isNext]);
  return status;
};

export default usePreparedAudio;
