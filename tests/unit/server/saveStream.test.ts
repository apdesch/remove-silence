import { readFile, stat } from "node:fs/promises";
import { ReadableStream } from "node:stream/web";
import { afterEach, describe, expect, it } from "vitest";

import createMediaId from "@/lib/server/createMediaId";
import getMediaPaths from "@/lib/server/getMediaPaths";
import removeMedia from "@/lib/server/removeMedia";
import saveStream from "@/lib/server/saveStream";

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
