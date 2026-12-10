import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { SequenceMode } from "@/lib/timeline/buildSequence";

import makeExport from "@/lib/server/makeExport";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-make-export-${process.pid}`);
const exportsDirectory = join(directory, "exports");
const sourcePath = join(directory, "source");
const exportId = "3f2a7c1e-9b4d-4e8a-a1c2-5d6e7f8a9b0c";

// What upload stores for a 10 s, 25 fps H.264 file with 48 kHz AAC.
const record = {
  fileName: "take 1.mp4",
  info: {
    durationSeconds: 10,
    audio: { codec: "aac", sampleRate: 48_000 },
    video: {
      codec: "h264",
      profile: "High",
      frameRate: { numerator: 25, denominator: 1 },
      isVariableFrameRate: false,
    },
    startTimecode: null,
  },
};

const kept = [{ start: 25, end: 75 }, { start: 150, end: 200 }];
const ripple: SequenceMode = "ripple";

const exportAs = (
  format: "mp4" | "wav",
  signal = new AbortController().signal,
) => {
  const progress: number[] = [];
  const done = makeExport({
    exportId,
    record,
    sourcePath,
    exportsDirectory,
    request: {
      format,
      mode: ripple,
      kept,
      fades: false,
    },
  }, { signal, onProgress: (fraction) => progress.push(fraction) });
  return { done, progress };
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=25"],
    ...["-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000"],
    ...["-t", "10", "-c:v", "libx264", "-c:a", "aac", "-f", "mp4", sourcePath],
  ], { timeoutMs: 60_000 });
}, 60_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

const countFrames = async (name: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v", "-count_frames"],
    ...["-show_entries", "stream=codec_name,nb_read_frames"],
    ...["-of", "csv=p=0", join(exportsDirectory, name)],
  ]);
  return result.ok ? result.stdout.trim() : result.stderr;
};

const exportWebm = async (codec: string, encoder: string) => {
  const webmPath = join(directory, `${codec}.webm`);
  await runTool("ffmpeg", [
    ...["-v", "error", "-i", sourcePath, "-c:v", encoder],
    ...["-c:a", "libopus", webmPath],
  ], { timeoutMs: 60_000 });
  const { info } = record;
  const audio = { ...info.audio, codec: "opus" };
  const video = { ...info.video, codec };
  const signal = new AbortController().signal;
  return makeExport({
    exportId,
    record: {
      fileName: `${codec}.webm`,
      info: { ...info, audio, video },
    },
    sourcePath: webmPath,
    exportsDirectory,
    request: {
      format: "source",
      mode: ripple,
      kept,
      fades: true,
    },
  }, { signal, onProgress: () => undefined });
};

describe("makeExport", () => {
  it("keeps 100 frames and records the download name", async () => {
    const { done, progress } = exportAs("mp4");
    expect(await done).toBe(true);
    const output = join(exportsDirectory, `${exportId}.mp4`);
    const result = await runTool("ffprobe", [
      ...["-v", "error", "-select_streams", "v", "-count_packets"],
      ...["-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", output],
    ]);
    expect(result.ok && result.stdout.trim()).toBe("100");
    const details = await readFile(join(exportsDirectory, `${exportId}.json`));
    expect(JSON.parse(details.toString())).toEqual({
      fileName: "take 1-cut.mp4",
      extension: "mp4",
    });
    expect(progress.at(-1)).toBeGreaterThan(0.9);
  }, 60_000);

  it.each([["vp8", "libvpx"], ["vp9", "libvpx-vp9"]])(
    "keeps a %s WebM's codec and 100 frames",
    async (codec, encoder) => {
      expect(await exportWebm(codec, encoder)).toBe(true);
      expect(await countFrames(`${exportId}.webm`)).toBe(`${codec},100`);
    },
    60_000,
  );

  it("leaves only finished files behind", async () => {
    const names = await readdir(exportsDirectory);
    expect(names.filter((name) => /partial|filter/.test(name))).toEqual([]);
  });

  it("stops when canceled and keeps nothing", async () => {
    const controller = new AbortController();
    const { done } = exportAs("wav", controller.signal);
    controller.abort();
    expect(await done).toBe(false);
    const names = await readdir(exportsDirectory);
    expect(names.filter((name) => name.endsWith(".wav"))).toEqual([]);
  }, 60_000);
});
