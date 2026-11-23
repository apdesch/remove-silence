import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { MEDIA_ROOT } from "./mediaRoot";
import { isMediaId, removeMedia } from "./storage";

const DAY_MS = 24 * 60 * 60 * 1000;

const listMediaIds = async () => {
  try {
    const names = await readdir(MEDIA_ROOT);
    return names.filter(isMediaId);
  } catch {
    return [];
  }
};

const isStale = async (id: string, cutoffMs: number) => {
  try {
    const { mtimeMs } = await stat(join(MEDIA_ROOT, id));
    return mtimeMs < cutoffMs;
  } catch {
    return false;
  }
};

const sweepStaleMedia = async (maxAgeMs = DAY_MS, nowMs = Date.now()) => {
  const ids = await listMediaIds();
  const staleness = await Promise.all(ids.map((id) => {
    return isStale(id, nowMs - maxAgeMs);
  }));
  const staleIds = ids.filter((_, index) => staleness[index]);
  await Promise.all(staleIds.map(removeMedia));
  return staleIds;
};

export default sweepStaleMedia;
