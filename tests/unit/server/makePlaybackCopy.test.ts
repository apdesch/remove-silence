import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import makePlaybackCopy from "@/lib/server/makePlaybackCopy";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-copy-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

const copyOf = (
  sourceName: string,
  signal = new AbortController().signal,
  audioOffset = 0,
) => {
  const progress: number[] = [];
  const done = makePlaybackCopy({
    sourcePath: pathTo(sourceName),
    outputPath: pathTo(`${sourceName}.mp4`),
    audio: { offsetSamples: audioOffset, hasInvalidSamples: false },
    isBackground: false,
    signal,
    onProgress: (fraction) => progress.push(fraction),
  });
  return { done, progress };
};

const probeVideo = async (name: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0", "-count_packets"],
    "-show_entries",
    "stream=nb_read_packets,r_frame_rate,width,height,start_time"
      + ":stream_tags=timecode",
    ...["-of", "json", pathTo(name)],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  return JSON.parse(result.stdout).streams[0];
};

// When each frame is shown, in seconds.
const frameTimes = async (name: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0"],
    ...["-show_entries", "packet=pts_time", "-of", "csv=p=0", pathTo(name)],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  const times = result.stdout.trim().split("\n").map(Number);
  return times.sort((first, second) => first - second);
};

// Where the copy's one click is heard, in samples.
const findClick = async (name: string) => {
  const output = pathTo(`${name}.pcm`);
  await runTool("ffmpeg", [
    ...["-v", "error", "-i", pathTo(name), "-ac", "1", "-ar", "48000"],
    ...["-f", "s16le", output],
  ]);
  const bytes = await readFile(output);
  const samples = new Int16Array(bytes.buffer, bytes.byteOffset);
  return samples.findIndex((sample) => Math.abs(sample) > 8000);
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
  // A picture that starts half a second after its sound; the sound clicks
  // on from 1.5 s, which is 1 s into the picture.
  await runTool("ffmpeg", [
    ...["-v", "error", "-itsoffset", "0.5", "-f", "lavfi"],
    ...["-i", "testsrc=size=320x180:rate=30:duration=2", "-f", "lavfi"],
    ...["-i", "aevalsrc='if(gte(t,1.5),0.8*sin(6283*t),0)':s=48000:d=2.5"],
    ...["-fps_mode", "passthrough", "-c:v", "libx264", "-c:a", "pcm_s16le"],
    pathTo("late-picture.mov"),
  ]);
  // A second at 30 fps, then one at 24, whose frames fall between. As MP4
  // first: copied into MKV, it claims one rate for both.
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=320x180:rate=30:duration=1"],
    ...["-f", "lavfi", "-i", "testsrc=size=320x180:rate=24:duration=1"],
    ...["-filter_complex", "[0:v][1:v]concat=n=2[v]", "-map", "[v]"],
    ...["-fps_mode", "passthrough", "-enc_time_base", "1:1000"],
    ...["-c:v", "libx264", pathTo("uneven.mp4")],
  ]);
  await runTool("ffmpeg", [
    ...["-v", "error", "-i", pathTo("uneven.mp4"), "-c", "copy"],
    pathTo("uneven.mkv"),
  ]);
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

  it("shows every frame when the original does", async () => {
    const { done } = copyOf("uneven.mkv");
    expect(await done).toBe(true);
    const times = await frameTimes("uneven.mkv.mp4");
    const originals = await frameTimes("uneven.mkv");
    const start = originals[0] ?? 0;
    expect(times).toHaveLength(54);
    const drifts = times.map((time, frame) => {
      return Math.abs(time - (originals[frame] ?? 0) + start);
    });
    expect(Math.max(...drifts)).toBeLessThan(0.001);
  });

  it("starts the sound and the picture together", async () => {
    const { signal } = new AbortController();
    const { done } = copyOf("late-picture.mov", signal, -24_000);
    expect(await done).toBe(true);
    const copy = await probeVideo("late-picture.mov.mp4");
    expect(Number(copy.start_time)).toBe(0);
    // AAC smears a sharp start over a few samples.
    const click = await findClick("late-picture.mov.mp4");
    expect(Math.abs(click - 48_000)).toBeLessThan(48);
  }, 60_000);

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
