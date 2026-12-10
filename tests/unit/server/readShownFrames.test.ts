import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import probeMedia from "@/lib/server/probeMedia";
import readShownFrames from "@/lib/server/readShownFrames";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-frames-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

const source = [
  ...["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=160x90:rate=30"],
  ...["-f", "lavfi", "-i", "sine=sample_rate=48000", "-t", "6"],
];

// Two passes, so the encoder adds its hidden frames.
const makeVp8 = async () => {
  const vp8 = [
    ...["-c:v", "libvpx", "-auto-alt-ref", "1", "-lag-in-frames", "16"],
    ...["-b:v", "800k", "-passlogfile", pathTo("pass")],
  ];
  const first = [...vp8, "-pass", "1", "-an", "-f", "null", "-"];
  await runTool("ffmpeg", [...source, ...first], { timeoutMs: 60_000 });
  const second = [...vp8, "-pass", "2", "-c:a", "libopus"];
  const output = pathTo("hidden.webm");
  await runTool("ffmpeg", [...source, ...second, output], {
    timeoutMs: 60_000,
  });
};

const countPackets = async (name: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0", "-count_packets"],
    ...["-show_entries", "stream=nb_read_packets", "-of", "csv=p=0"],
    pathTo(name),
  ]);
  return result.ok ? Number(result.stdout.trim()) : null;
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await makeVp8();
  await runTool("ffmpeg", [
    ...source,
    ...["-c:v", "libx264", "-c:a", "aac", pathTo("camera.ts")],
  ], { timeoutMs: 60_000 });
}, 120_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

const countShown = async (name: string) => {
  return (await readShownFrames(pathTo(name)))?.count;
};

describe("readShownFrames", () => {
  it("leaves out a VP8 video's hidden frames", async () => {
    expect(await countPackets("hidden.webm")).toBeGreaterThan(180);
    expect(await countShown("hidden.webm")).toBe(180);
  });

  it("gives the VP8 video its exact length", async () => {
    const probe = await probeMedia(pathTo("hidden.webm"));
    expect(probe.ok && probe.info.durationSeconds).toBe(6);
  });

  it("counts an MPEG-TS file, whose track ffprobe lists twice", async () => {
    expect(await countShown("camera.ts")).toBe(180);
  });

  it("counts nothing in a file it can't read", async () => {
    expect(await countShown("missing.webm")).toBeUndefined();
  });
});
