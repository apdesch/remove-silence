import { useEffect, useState } from "react";
import { z } from "zod";

type CopyState =
  | "none"
  | "queued"
  | "running"
  | "done"
  | "failed"
  | "canceled";

type CopyStatus = Readonly<{ state: CopyState; progress: number }>;

type PlaybackCopy = Readonly<{
  status: CopyStatus | null;
  cancel: () => void;
  retry: () => void;
}>;

const copyStatusSchema: z.ZodType<CopyStatus> = z.object({
  state: z.enum(["none", "queued", "running", "done", "failed", "canceled"]),
  progress: z.number().min(0).max(1),
});

const pollMilliseconds = 500;
const failed: CopyStatus = { state: "failed", progress: 0 };

const isFinished = (status: CopyStatus) => {
  return status.state !== "queued" && status.state !== "running";
};

const readStatus = async (response: Response) => {
  if (!response.ok) return failed;
  const parsed = copyStatusSchema.safeParse(await response.json());
  return parsed.success ? parsed.data : failed;
};

const requestStatus = (url: string, init: RequestInit) => {
  return fetch(url, init).then(readStatus).catch(() => failed);
};

const wait = (milliseconds: number) => {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
};

type Follow = Readonly<{
  mediaId: string;
  signal: AbortSignal;
  onStatus: (status: CopyStatus) => void;
}>;

// Starts (or joins) the copy, then polls until it's done, failed or
// canceled, or the stage stops caring (the signal).
const followCopy = async ({ mediaId, signal, onStatus }: Follow) => {
  const url = `/api/media/${mediaId}/playback-copy`;
  let status = await requestStatus(url, { method: "POST", signal });
  while (!signal.aborted) {
    onStatus(status);
    if (isFinished(status)) return;
    await wait(pollMilliseconds);
    status = await requestStatus(`${url}/status`, { signal });
  }
};

// Made automatically, with no prompt, whenever the browser can't play the
// original (DESIGN_SPEC §10). Try again starts a new round.
const usePlaybackCopy = (mediaId: string, isNeeded: boolean): PlaybackCopy => {
  const [status, setStatus] = useState<CopyStatus | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!isNeeded) return;
    const controller = new AbortController();
    const follow = { mediaId, signal: controller.signal, onStatus: setStatus };
    void followCopy(follow);
    return () => controller.abort();
  }, [mediaId, isNeeded, round]);
  const cancel = () => {
    void fetch(`/api/media/${mediaId}/playback-copy`, { method: "DELETE" });
  };
  const retry = () => {
    setStatus(null);
    setRound((count) => count + 1);
  };
  return { status: isNeeded ? status : null, cancel, retry };
};

export type { CopyStatus, PlaybackCopy };
export default usePlaybackCopy;
