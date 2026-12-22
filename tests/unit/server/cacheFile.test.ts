import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import cacheFile from "@/lib/server/cacheFile";

const directory = join(tmpdir(), `remove-silence-cache-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

const writeText = async (path: string) => {
  await writeFile(path, "kept");
  return true;
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("cacheFile", () => {
  it("puts the finished file in place", async () => {
    expect(await cacheFile(pathTo("made"), writeText)).toBe(true);
    expect(await readFile(pathTo("made"), "utf8")).toBe("kept");
  });

  it("keeps nothing when nothing was made, or writing fails", async () => {
    const giveUp = async (path: string) => {
      await writeText(path);
      return false;
    };
    const fail = async (path: string) => {
      await writeText(path);
      throw new Error("disk trouble");
    };
    expect(await cacheFile(pathTo("none"), giveUp)).toBe(false);
    await expect(cacheFile(pathTo("none"), fail)).rejects.toThrow("disk");
    const names = await readdir(directory);
    expect(names.filter((name) => name.startsWith("none"))).toEqual([]);
  });

  it("is false when the upload was deleted meanwhile", async () => {
    expect(await cacheFile(pathTo("deleted/gap.json"), writeText)).toBe(false);
  });
});
