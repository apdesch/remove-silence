import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import readKeyframeGap from "@/lib/server/readKeyframeGap";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-gap-${process.pid}`);
const pathTo = (name: string) => join(directory, name);

// 3 s at 25 fps with a keyframe every 50 frames: 2 s, then 1 s to the end.
const makeVideo = (name: string) => {
  return runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=160x90:rate=25:duration=3"],
    ...["-pix_fmt", "yuv420p", "-g", "50", "-keyint_min", "50"],
    ...["-sc_threshold", "0", "-c:v", "libx264", pathTo(name)],
  ]);
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await makeVideo("gop.mp4");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("readKeyframeGap", () => {
  it("reads the longest gap and keeps it beside the file", async () => {
    const saved = pathTo("gop-gap.json");
    const gap = await readKeyframeGap(pathTo("gop.mp4"), saved);
    expect(gap?.seconds).toBeCloseTo(2, 2);
    expect(JSON.parse(await readFile(saved, "utf8"))).toEqual(gap);
  });

  it("answers from the saved gap next time", async () => {
    const saved = pathTo("saved-gap.json");
    await writeFile(saved, JSON.stringify({ seconds: 7.5 }));
    const gap = await readKeyframeGap(pathTo("missing.mp4"), saved);
    expect(gap?.seconds).toBe(7.5);
  });

  it("is null for a file it can't index", async () => {
    await writeFile(pathTo("not-video.mp4"), "not a video");
    const gap = await readKeyframeGap(
      pathTo("not-video.mp4"),
      pathTo("not-video-gap.json"),
    );
    expect(gap).toEqual({ seconds: null });
  });

  it("is null when the upload was deleted meanwhile", async () => {
    const deleted = pathTo("deleted/gap.json");
    expect(await readKeyframeGap(pathTo("gop.mp4"), deleted)).toBeNull();
  });
});
