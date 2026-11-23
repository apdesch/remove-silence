import { readFile, stat } from "node:fs/promises";
import { ReadableStream } from "node:stream/web";
import { afterEach, describe, expect, it } from "vitest";
import createMediaId from "@/lib/server/createMediaId";
import getMediaPaths from "@/lib/server/getMediaPaths";
import isMediaId from "@/lib/server/isMediaId";
import removeMedia from "@/lib/server/removeMedia";
import saveStream from "@/lib/server/saveStream";
import readUploadLimit from "@/lib/server/readUploadLimit";

const streamOf = (...chunks: readonly string[]) => {
  return ReadableStream.from(chunks.map((chunk) => Buffer.from(chunk)));
};

const created: string[] = [];

const newMediaId = async () => {
  const id = await createMediaId();
  if (!id) throw new Error("the media folder is unsafe");
  created.push(id);
  return id;
};

const sourcePath = (id: string) => getMediaPaths(id)?.source ?? "";

afterEach(async () => {
  await Promise.all(created.map(removeMedia));
});

describe("media ids", () => {
  it("accepts only v4 UUIDs", () => {
    expect(isMediaId("3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f")).toBe(true);
    expect(isMediaId("../../etc")).toBe(false);
    expect(isMediaId("3F2B8C1E-9D4A-4B7E-8C2F-1A2B3C4D5E6F")).toBe(false);
    expect(isMediaId("")).toBe(false);
  });

  it("builds paths only for valid ids", () => {
    expect(getMediaPaths("../outside")).toBeNull();
    const paths = getMediaPaths("3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f");
    expect(paths?.source).toMatch(/remove-silence-\d+\/3f2b8c1e-.+\/source$/);
  });
});

describe("saveStream", () => {
  it("writes the streamed bytes", async () => {
    const id = await newMediaId();
    const stream = streamOf("abc", "def");
    const result = await saveStream(stream, sourcePath(id), 100);
    expect(result).toBe("saved");
    expect(await readFile(sourcePath(id), "utf8")).toBe("abcdef");
  });

  it("stops at the size limit", async () => {
    const id = await newMediaId();
    const stream = streamOf("12345", "67890");
    expect(await saveStream(stream, sourcePath(id), 8)).toBe("too-large");
  });

  it("rejects an empty body", async () => {
    const id = await newMediaId();
    expect(await saveStream(streamOf(), sourcePath(id), 100)).toBe("empty");
  });

  it("never overwrites an existing file", async () => {
    const id = await newMediaId();
    await saveStream(streamOf("first"), sourcePath(id), 100);
    const second = await saveStream(streamOf("second"), sourcePath(id), 100);
    expect(second).toBe("write-failed");
    expect(await readFile(sourcePath(id), "utf8")).toBe("first");
  });

  it("removes the whole media folder", async () => {
    const id = await newMediaId();
    await saveStream(streamOf("data"), sourcePath(id), 100);
    await removeMedia(id);
    await expect(stat(sourcePath(id))).rejects.toThrow();
  });
});

describe("readUploadLimit", () => {
  it("uses a valid byte count from the environment", () => {
    expect(readUploadLimit("5000")).toBe(5000);
  });

  it("falls back to 64 GiB for missing or invalid values", () => {
    const fallback = 64 * 1024 ** 3;
    expect(readUploadLimit(undefined)).toBe(fallback);
    expect(readUploadLimit("lots")).toBe(fallback);
    expect(readUploadLimit("-1")).toBe(fallback);
  });
});
