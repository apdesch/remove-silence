import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { StreamableRange } from "@/lib/media/parseByteRange";
import streamFile from "@/lib/server/streamFile";

const full: StreamableRange = { kind: "full" };
const folders: string[] = [];

const makeFile = async (contents: string) => {
  const folder = await mkdtemp(path.join(tmpdir(), "stream-file-"));
  folders.push(folder);
  const filePath = path.join(folder, "source");
  await writeFile(filePath, contents);
  return filePath;
};

afterEach(async () => {
  const removals = folders.splice(0).map((folder) => {
    return rm(folder, { recursive: true, force: true });
  });
  await Promise.all(removals);
});

describe("streamFile", () => {
  it("answers 404 when the file is already gone", async () => {
    const filePath = await makeFile("abc");
    await rm(filePath);
    const file = { path: filePath, sizeBytes: 3, contentType: "audio/wav" };
    const response = await streamFile(file, full);
    expect(response.status).toBe(404);
  });

  it("finishes the stream when the file is deleted after opening", async () => {
    const filePath = await makeFile("abcdef");
    const file = { path: filePath, sizeBytes: 6, contentType: "audio/wav" };
    const response = await streamFile(file, full);
    await rm(filePath);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("abcdef");
  });
});
