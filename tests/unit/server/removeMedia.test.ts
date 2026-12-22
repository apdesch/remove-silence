import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import createMediaId from "@/lib/server/createMediaId";
import mediaRoot from "@/lib/server/mediaRoot";
import removeMedia from "@/lib/server/removeMedia";

const writeUntil = async (directory: string, endMs: number) => {
  while (Date.now() < endMs) {
    const path = join(directory, `file-${Math.random()}`);
    await writeFile(path, "x").catch(() => undefined);
  }
};

describe("removeMedia", () => {
  it("removes a folder that's still being written into", async () => {
    const id = await createMediaId();
    if (!id) throw new Error("no media folder");
    const directory = join(mediaRoot, id);
    const writing = writeUntil(directory, Date.now() + 40);
    await removeMedia(id);
    await writing;
    await expect(access(directory)).rejects.toThrow("ENOENT");
  });

  it("ignores ids that aren't uploads", async () => {
    await expect(removeMedia("../outside")).resolves.toBeUndefined();
  });
});
