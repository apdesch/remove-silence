import { useEffect, useState } from "react";
import { z } from "zod";

type KeyframeGap = Readonly<{ seconds: number | null }>;

const gapSchema: z.ZodType<KeyframeGap> = z.object({
  seconds: z.number().nullable(),
});

// A playback copy has a keyframe each second; anything sparser seeks
// slowly enough (over 100 ms in Firefox) to stall a skip.
const longestQuickGap = 1.25;

const fetchGap = async (url: string, signal: AbortSignal) => {
  const response = await fetch(url, { signal }).catch(() => null);
  if (!response?.ok) return null;
  const parsed = gapSchema.safeParse(await response.json().catch(() => null));
  return parsed.success ? parsed.data.seconds : null;
};

// True once the server finds the video's keyframes so far apart that it
// should play from a playback copy. Asked once, when isEnabled.
const useDistantKeyframes = (mediaId: string, isEnabled: boolean) => {
  const [gap, setGap] = useState<number | null>(null);
  useEffect(() => {
    if (!isEnabled) return;
    const controller = new AbortController();
    const url = `/api/media/${mediaId}/keyframe-gap`;
    void fetchGap(url, controller.signal).then(setGap);
    return () => controller.abort();
  }, [mediaId, isEnabled]);
  return isEnabled && gap !== null && gap > longestQuickGap;
};

export default useDistantKeyframes;
