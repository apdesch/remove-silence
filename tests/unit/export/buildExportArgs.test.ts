import { mkdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { MediaFormat } from "@/lib/export/chooseEncoding";
import type { SequenceMode } from "@/lib/timeline/buildSequence";

import buildCutFilter from "@/lib/export/buildCutFilter";
import buildExportArgs from "@/lib/export/buildExportArgs";
import chooseEncoding from "@/lib/export/chooseEncoding";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-export-${process.pid}`);
const pathTo = (name: string) => join(directory, name);
const ntsc = { numerator: 30000, denominator: 1001 };
// 30 + 63 frames; samples 16,016–64,064 and 160,160–261,061.
const kept = [{ start: 10, end: 40 }, { start: 100, end: 163 }];
const keptFrames = 93;
const keptSamples = 148_949;
const source = {
  fileName: "take.mov",
  videoCodec: "prores",
  videoProfile: "HQ",
  audioCodec: "pcm_s16le",
};

const ripple: SequenceMode = "ripple";
const gaps: SequenceMode = "gaps";

const exportAs = async (format: MediaFormat, mode: SequenceMode = ripple) => {
  const encoding = chooseEncoding(format, source);
  const filter = buildCutFilter(kept, {
    rate: ntsc,
    sampleRate: 48_000,
    hasVideo: encoding.video !== null,
    mode,
  });
  const name = mode === ripple ? `cut-${format}` : `gaps-${format}`;
  const outputPath = pathTo(`${name}.${encoding.extension}`);
  const result = await runTool("ffmpeg", buildExportArgs({
    sourcePath: pathTo("take.mov"),
    outputPath,
    encoding,
    filterArgs: ["-filter_complex", filter],
    startTimecode: "01:00:00;00",
    rate: ntsc,
    sampleRate: 48_000,
  }), { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return outputPath;
};

const probe = async (path: string, entries: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-count_packets", "-show_entries", entries],
    ...["-of", "json", path],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  return JSON.parse(result.stdout).streams;
};

const countVideoFrames = async (path: string) => {
  const streams = await probe(path, "stream=codec_type,nb_read_packets");
  return streams.find((stream: { codec_type: string }) => {
    return stream.codec_type === "video";
  })?.nb_read_packets;
};

const decodedSamples = async (path: string) => {
  const pcmPath = `${path}.pcm`;
  const result = await runTool("ffmpeg", [
    ...["-v", "error", "-i", path, "-map", "0:a", "-ac", "1"],
    ...["-f", "s16le", pcmPath],
  ], { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return (await stat(pcmPath)).size / 2;
};

// Each track's stated length in its own time base: no gaps where the
// removed time was.
const trackLengths = async (path: string) => {
  const streams = await probe(path, "stream=codec_type,duration_ts");
  return streams.map((stream: { codec_type: string; duration_ts: number }) => {
    return [stream.codec_type, stream.duration_ts];
  });
};

// The loudest sample in [from, to) of a file decodedSamples has read.
const peakIn = async (path: string, from: number, to: number) => {
  const pcm = await readFile(`${path}.pcm`);
  const levels = Array.from({ length: to - from }, (_, index) => {
    return Math.abs(pcm.readInt16LE((from + index) * 2));
  });
  return levels.reduce((peak, level) => Math.max(peak, level), 0);
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=320x180:rate=30000/1001"],
    ...["-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000"],
    ...["-frames:v", "200", "-shortest", "-c:v", "prores_ks"],
    ...["-c:a", "pcm_s16le", "-timecode", "01:00:00;00"],
    pathTo("take.mov"),
  ], { timeoutMs: 60_000 });
}, 60_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("buildExportArgs", () => {
  it("cuts QuickTime to exact frames, samples and timecode", async () => {
    const path = await exportAs("mov");
    expect(await countVideoFrames(path)).toBe(String(keptFrames));
    const [video] = await probe(path, "stream=codec_name:stream_tags=timecode");
    expect(video.codec_name).toBe("prores");
    expect(video.tags.timecode).toBe("01:00:00;00");
    // 93 frames × 1,001 in a 1/30,000 time base.
    expect((await trackLengths(path)).slice(0, 2)).toEqual([
      ["video", 93_093],
      ["audio", keptSamples],
    ]);
  }, 60_000);

  it("keeps every kept sample, not one more", async () => {
    const path = pathTo("cut-mov.mov");
    expect(await decodedSamples(path)).toBe(keptSamples);
  }, 60_000);

  it("cuts MP4 to exact frames, with AAC's stated length exact", async () => {
    const path = await exportAs("mp4");
    expect(await countVideoFrames(path)).toBe(String(keptFrames));
    // AAC pads its last block; the track's length says where it ends.
    expect((await trackLengths(path)).slice(0, 2)).toEqual([
      ["video", 93_093],
      ["audio", keptSamples],
    ]);
  }, 60_000);

  it("keeps the source's own codecs for Same as source", async () => {
    const path = await exportAs("source");
    expect(await countVideoFrames(path)).toBe(String(keptFrames));
    const streams = await probe(path, "stream=codec_name");
    const codecs = streams.map((stream: { codec_name?: string }) => {
      return stream.codec_name;
    });
    expect(codecs.slice(0, 2)).toEqual(["prores", "pcm_s16le"]);
  }, 60_000);

  it("cuts WAV, MP3 and Ogg audio to exact samples", async () => {
    expect(await decodedSamples(await exportAs("wav"))).toBe(keptSamples);
    expect(await decodedSamples(await exportAs("mp3"))).toBe(keptSamples);
    expect(await decodedSamples(await exportAs("ogg"))).toBe(keptSamples);
  }, 60_000);

  it("with gaps keeps every frame and sample, muting gaps", async () => {
    const original = pathTo("take.mov");
    const path = await exportAs("mov", gaps);
    expect(await countVideoFrames(path))
      .toBe(await countVideoFrames(original));
    expect(await decodedSamples(path)).toBe(await decodedSamples(original));
    expect(await peakIn(path, 0, 16_016)).toBe(0);
    expect(await peakIn(path, 16_016, 64_064)).toBeGreaterThan(1000);
    expect(await peakIn(path, 64_064, 160_160)).toBe(0);
    expect(await peakIn(path, 160_160, 261_061)).toBeGreaterThan(1000);
    expect(await peakIn(path, 261_061, 300_000)).toBe(0);
  }, 60_000);
});
