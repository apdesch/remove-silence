import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import readVideoIndex from "@/lib/server/readVideoIndex";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-index-${process.pid}`);
const pathTo = (name: string) => join(directory, name);

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  // 2 s at 25 fps, 4:2:0, a keyframe every 10 frames, plus a tone.
  await runTool("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "testsrc=size=320x180:rate=25:duration=2",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:sample_rate=48000:duration=2",
    "-pix_fmt",
    "yuv420p",
    "-g",
    "10",
    "-keyint_min",
    "10",
    "-sc_threshold",
    "0",
    pathTo("clip.mp4"),
  ]);
  await runTool("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=1",
    pathTo("tone.wav"),
  ]);
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("readVideoIndex", () => {
  it("lists every frame's packet with its keyframes and setup", async () => {
    const index = await readVideoIndex(pathTo("clip.mp4"));
    expect(index?.codec).toMatch(/^avc1\.64/);
    expect(index?.codedWidth).toBe(320);
    expect(index?.packets.pts.length).toBe(50);
    const keys = [...(index?.packets.isKey ?? [])].flatMap((isKey, at) => {
      return isKey ? [at] : [];
    });
    expect(keys.length).toBe(5);
    expect(index?.description[0]).toBe(1);
  });

  it("gives null for a file without video", async () => {
    expect(await readVideoIndex(pathTo("tone.wav"))).toBeNull();
  });
});
