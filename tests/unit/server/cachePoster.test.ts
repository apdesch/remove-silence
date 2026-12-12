import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import cachePoster from "@/lib/server/cachePoster";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-poster-${process.pid}`);
const pathTo = (name: string) => join(directory, name);

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await runTool("ffmpeg", [
    "-v", "error", "-f", "lavfi",
    "-i", "testsrc=size=320x180:rate=25:duration=1",
    "-pix_fmt", "yuv420p", pathTo("clip.mp4"),
  ]);
  await runTool("ffmpeg", [
    "-v", "error", "-f", "lavfi",
    "-i", "sine=frequency=440:duration=1", pathTo("tone.wav"),
  ]);
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("cachePoster", () => {
  it("saves a video's first frame as a JPEG", async () => {
    expect(await cachePoster(pathTo("clip.mp4"), pathTo("poster.jpg")))
      .toBe(true);
    const bytes = await readFile(pathTo("poster.jpg"));
    expect([...bytes.subarray(0, 2)]).toEqual([0xff, 0xd8]);
  });

  it("makes nothing for an audio file and leaves no partial file", async () => {
    expect(await cachePoster(pathTo("tone.wav"), pathTo("none.jpg")))
      .toBe(false);
    const names = await readdir(directory);
    expect(names.filter((name) => name.startsWith("none"))).toEqual([]);
  });
});
