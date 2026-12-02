import { useEffect, useState } from "react";
import { z } from "zod";

type HealthStatus = Readonly<{ isReady: boolean }>;

const healthSchema: z.ZodType<HealthStatus> = z.object({
  isReady: z.boolean(),
});

// Only a clear "not ready" from the server counts: a failed or garbled
// check leaves the app usable rather than locking it behind the notice.
const readIsMissing = async (response: Response) => {
  if (!response.ok) return false;
  const parsed = healthSchema.safeParse(await response.json());
  return parsed.success && !parsed.data.isReady;
};

const useFfmpegMissing = () => {
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then(readIsMissing)
      .then(setIsMissing)
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return isMissing;
};

export default useFfmpegMissing;
