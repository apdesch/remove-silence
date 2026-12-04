import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

import isMediaId from "./isMediaId";
import mediaRoot from "./mediaRoot";
import removeMedia from "./removeMedia";

const dayInMilliseconds = 24 * 60 * 60 * 1000;

const listMediaIds = async () => {
  try {
    const names = await readdir(mediaRoot);
    return names.filter(isMediaId);
  } catch {
    return [];
  }
};

const isStale = async (id: string, cutoffMs: number) => {
  try {
    const { mtimeMs } = await stat(join(mediaRoot, id));
    return mtimeMs < cutoffMs;
  } catch {
    return false;
  }
};

const sweepStaleMedia = async (
  maxAgeMs = dayInMilliseconds,
  nowMs = Date.now(),
) => {
  const ids = await listMediaIds();
  const staleness = await Promise.all(ids.map((id) => {
    return isStale(id, nowMs - maxAgeMs);
  }));
  const staleIds = ids.filter((_, index) => staleness[index]);
  await Promise.all(staleIds.map(removeMedia));
  return staleIds;
};

export default sweepStaleMedia;
