import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import mediaRoot from "@/lib/server/mediaRoot";
import readMedia from "@/lib/server/readMedia";

const ids: string[] = [];

const storeMetadata = async (write: (id: string) => string) => {
  const id = randomUUID();
  ids.push(id);
  await mkdir(join(mediaRoot, id), { recursive: true });
  await writeFile(join(mediaRoot, id, "metadata.json"), write(id));
  return id;
};

const spyOnWarnings = () => {
  return vi.spyOn(console, "warn").mockImplementation(() => undefined);
};

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await Promise.all(ids.map((id) => {
    return rm(join(mediaRoot, id), { recursive: true, force: true });
  }));
});

describe("readMedia", () => {
  it("reads a stored record", async () => {
    const record = {
      fileName: "talk.wav",
      sizeBytes: 44,
      info: {
        formatName: "wav",
        durationSeconds: 1,
        audio: { offsetSamples: 0, hasInvalidSamples: false },
        video: null,
      },
    };
    const id = await storeMetadata((newId) => {
      return JSON.stringify({ id: newId, ...record });
    });
    expect((await readMedia(id))?.record).toEqual({ id, ...record });
  });

  it("treats an unknown id as missing, quietly", async () => {
    const warnings = spyOnWarnings();
    expect(await readMedia(randomUUID())).toBeNull();
    expect(warnings).not.toHaveBeenCalled();
  });

  it("warns about unreadable details, without their text", async () => {
    const warnings = spyOnWarnings();
    const id = await storeMetadata(() => "{ secret talk notes");
    expect(await readMedia(id)).toBeNull();
    expect(warnings).toHaveBeenCalledWith(
      `Media ${id}: its stored details can't be read`,
    );
  });
});
