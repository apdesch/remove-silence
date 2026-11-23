import { randomUUID } from "node:crypto";
import { mkdir, rm, stat, utimes } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { MEDIA_ROOT } from "@/lib/server/mediaRoot";
import sweepStaleMedia from "@/lib/server/sweepStaleMedia";

const DAY_MS = 24 * 60 * 60 * 1000;
const staleId = randomUUID();
const freshId = randomUUID();
const otherFolder = `not-media-${process.pid}`;

const exists = async (name: string) => {
  try {
    await stat(join(MEDIA_ROOT, name));
    return true;
  } catch {
    return false;
  }
};

const createFolder = async (name: string, ageMs: number) => {
  const path = join(MEDIA_ROOT, name);
  await mkdir(path, { recursive: true });
  const modified = new Date(Date.now() - ageMs);
  await utimes(path, modified, modified);
};

afterAll(async () => {
  const names = [staleId, freshId, otherFolder];
  await Promise.all(names.map((name) => {
    return rm(join(MEDIA_ROOT, name), {
      recursive: true,
      force: true
    });
  }));
});

describe("sweepStaleMedia", () => {
  it("removes old media folders and keeps everything else", async () => {
    await createFolder(staleId, 2 * DAY_MS);
    await createFolder(freshId, 0);
    await createFolder(otherFolder, 2 * DAY_MS);

    const removed = await sweepStaleMedia(DAY_MS);

    expect(removed).toContain(staleId);
    expect(await exists(staleId)).toBe(false);
    expect(await exists(freshId)).toBe(true);
    expect(await exists(otherFolder)).toBe(true);
  });
});
