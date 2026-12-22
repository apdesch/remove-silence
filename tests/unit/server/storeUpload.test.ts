import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import makeExport from "@/lib/server/makeExport";
import mediaRoot from "@/lib/server/mediaRoot";
import readMedia from "@/lib/server/readMedia";
import removeMedia from "@/lib/server/removeMedia";
import runTool from "@/lib/server/runTool";
import storeUpload from "@/lib/server/storeUpload";
import streamPcm from "@/lib/server/streamPcm";

const directory = join(tmpdir(), `remove-silence-upload-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

// Uploads go in a folder of their own, so other tests' never show up here.
vi.mock("@/lib/server/mediaRoot", async () => {
  const { tmpdir: findTemp } = await import("node:os");
  return { default: `${findTemp()}/remove-silence-uploads-${process.pid}` };
});

// One second of float audio whose sample 24,000 is this expression.
const makeRecording = (name: string, sample: string) => {
  return runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i"],
    `aevalsrc='if(eq(n,24000),${sample},0.4*sin(n/30))':s=48000:d=1`,
    ...["-c:a", "pcm_f32le", pathTo(name)],
  ]);
};

const requestFor = async (name: string, signal?: AbortSignal) => {
  return new Request("http://127.0.0.1/api/media", {
    method: "POST",
    headers: { "x-file-name": name },
    body: await readFile(pathTo(name)),
    signal,
  });
};

const uploadFile = async (name: string) => {
  const stored = await storeUpload(await requestFor(name));
  if (!stored.ok) throw new Error(stored.error);
  const media = await readMedia(stored.media.id);
  if (!media) throw new Error("not stored");
  return media;
};

// What detection and the waveform read.
const readSamples = async (name: string) => {
  const { record, paths } = await uploadFile(name);
  const response = await streamPcm({
    sourcePath: paths.source,
    signal: new AbortController().signal,
    channels: 1,
    audio: record.info.audio,
  });
  const samples = await response.arrayBuffer();
  const playback = await readFile(paths.playbackAudio);
  await removeMedia(record.id);
  return { samples: new Float32Array(samples), playback };
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await makeRecording("clean.wav", "0");
  await makeRecording("broken.wav", "0/0");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
  await rm(mediaRoot, { recursive: true, force: true });
});

describe("storeUpload", () => {
  it("reads an invalid sample as silence, and the rest as before", async () => {
    const clean = await readSamples("clean.wav");
    const broken = await readSamples("broken.wav");
    expect(broken.samples).toHaveLength(clean.samples.length);
    const furthest = clean.samples.reduce((most, sample, index) => {
      return Math.max(most, Math.abs(sample - (broken.samples[index] ?? 1)));
    }, 0);
    // Only the float math's own rounding.
    expect(furthest).toBeLessThan(1e-6);
    expect(broken.playback.equals(clean.playback)).toBe(true);
  });

  it("exports an MP3 despite an invalid sample", async () => {
    const { record, paths } = await uploadFile("broken.wav");
    const isMade = await makeExport({
      exportId: randomUUID(),
      record,
      sourcePath: paths.source,
      exportsDirectory: paths.exports,
      request: { format: "mp3", kept: [{ start: 0, end: 80 }], fades: false },
    }, { signal: new AbortController().signal, onProgress: () => undefined });
    await removeMedia(record.id);
    expect(isMade).toBe(true);
  });

  it("keeps nothing when it's canceled after the last byte", async () => {
    const controller = new AbortController();
    const request = await requestFor("clean.wav", controller.signal);
    const storing = storeUpload(request);
    controller.abort();
    expect(await storing).toEqual({ ok: false, error: "canceled" });
    expect(await readdir(mediaRoot)).toEqual([]);
  });
});
