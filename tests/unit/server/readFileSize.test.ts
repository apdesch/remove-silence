import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import readFileSize from "@/lib/server/readFileSize";

const directory = join(tmpdir(), `remove-silence-size-${process.pid}`);

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "five.bin"), "12345");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("readFileSize", () => {
  it("gives a file's size in bytes", async () => {
    expect(await readFileSize(join(directory, "five.bin"))).toBe(5);
  });

  it("gives null for a folder or a missing file", async () => {
    expect(await readFileSize(directory)).toBeNull();
    expect(await readFileSize(join(directory, "missing"))).toBeNull();
  });
});
