import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import makePlaybackCopy from "@/lib/server/makePlaybackCopy";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-copy-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

const copyOf = (sourceName: string, signal = new AbortController().signal) => {
  const progress: number[] = [];
  const done = makePlaybackCopy({
    sourcePath: pathTo(sourceName),
    outputPath: pathTo(`${sourceName}.mp4`),
    signal,
    onProgress: (fraction) => progress.push(fraction),
  });
  return { done, progress };
};

const probeVideo = async (name: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0", "-count_packets"],
    "-show_entries",
    "stream=nb_read_packets,r_frame_rate,width,height:stream_tags=timecode",
    ...["-of", "json", pathTo(name)],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  return JSON.parse(result.stdout).streams[0];
};

// Encoding the 1440p ProRes source takes longer than the default 10 s
// hook timeout on CI's two-core runners.
beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  // 61 frames at 29.97 drop-frame, larger than 1080p, starting at 1:00:00.
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=2560x1440:rate=30000/1001"],
    ...["-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000"],
    ...["-frames:v", "61", "-shortest", "-c:v", "prores_ks"],
    ...["-c:a", "pcm_s16le", "-timecode", "01:00:00;00"],
    pathTo("dropframe.mov"),
  ], { timeoutMs: 60_000 });
  await writeFile(pathTo("notes.txt"), "not media");
}, 60_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("makePlaybackCopy", () => {
  it("keeps the frame count, rate and start timecode", async () => {
    const { done, progress } = copyOf("dropframe.mov");
    expect(await done).toBe(true);
    const original = await probeVideo("dropframe.mov");
    const copy = await probeVideo("dropframe.mov.mp4");
    expect(original.nb_read_packets).toBe("61");
    expect(copy.nb_read_packets).toBe("61");
    expect(copy.r_frame_rate).toBe("30000/1001");
    expect(copy.tags.timecode).toBe("01:00:00;00");
    expect(progress.at(-1)).toBe(1);
  }, 60_000);

  it("scales down to fit 1920×1080", async () => {
    const copy = await probeVideo("dropframe.mov.mp4");
    expect([copy.width, copy.height]).toEqual([1920, 1080]);
  });

  it("stops when canceled and leaves nothing behind", async () => {
    const controller = new AbortController();
    const { done } = copyOf("dropframe.mov", controller.signal);
    controller.abort();
    expect(await done).toBe(false);
    const left = await readdir(directory);
    expect(left.filter((name) => name.includes(".partial"))).toEqual([]);
  }, 60_000);

  it("fails cleanly for a file that isn't media", async () => {
    const { done } = copyOf("notes.txt");
    expect(await done).toBe(false);
    const left = await readdir(directory);
    expect(left.filter((name) => name.startsWith("notes.txt."))).toEqual([]);
  });
});
