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

const exportAs = async (
  format: MediaFormat,
  mode: SequenceMode = ripple,
  fades = false,
) => {
  const encoding = chooseEncoding(format, source);
  const filter = buildCutFilter(kept, {
    rate: ntsc,
    audioOffset: 0,
    isVariableFrameRate: false,
    sampleRate: 48_000,
    hasVideo: encoding.video !== null,
    mode,
    fades,
  });
  const cut = mode === ripple ? `cut-${format}` : `gaps-${format}`;
  const name = fades ? `${cut}-faded` : cut;
  const outputPath = pathTo(`${name}.${encoding.extension}`);
  const result = await runTool("ffmpeg", buildExportArgs({
    sourcePath: pathTo("take.mov"),
    outputPath,
    encoding,
    keepsFrameTimes: false,
    filterArgs: ["-filter_complex", filter],
    startTimecode: "01:00:00;00",
    rate: ntsc,
    sampleRate: 48_000,
  }), { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return outputPath;
};

// The same cut of the 44.1 kHz take.
const exportAt44k = async (format: MediaFormat) => {
  const encoding = chooseEncoding(format, source);
  const timing = { rate: ntsc, sampleRate: 44_100 };
  const filter = buildCutFilter(kept, {
    ...timing,
    audioOffset: 0,
    isVariableFrameRate: false,
    hasVideo: encoding.video !== null,
    mode: ripple,
    fades: false,
  });
  const outputPath = pathTo(`cut-44k-${format}.${encoding.extension}`);
  const result = await runTool("ffmpeg", buildExportArgs({
    ...timing,
    sourcePath: pathTo("take-44k.mov"),
    outputPath,
    encoding,
    keepsFrameTimes: false,
    filterArgs: ["-filter_complex", filter],
    startTimecode: null,
  }), { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return outputPath;
};

// The same cut of the float take, audio only.
const exportFloat = async (format: MediaFormat) => {
  const floatSource = {
    ...source,
    fileName: "take-float.wav",
    videoCodec: null,
    audioCodec: "pcm_f32le",
  };
  const encoding = chooseEncoding(format, floatSource);
  const timing = { rate: ntsc, sampleRate: 48_000 };
  const filter = buildCutFilter(kept, {
    ...timing,
    audioOffset: 0,
    isVariableFrameRate: false,
    hasVideo: false,
    mode: ripple,
    fades: false,
  });
  const outputPath = pathTo(`cut-float-${format}.${encoding.extension}`);
  const result = await runTool("ffmpeg", buildExportArgs({
    ...timing,
    sourcePath: pathTo("take-float.wav"),
    outputPath,
    encoding,
    keepsFrameTimes: false,
    filterArgs: ["-filter_complex", filter],
    startTimecode: null,
  }), { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return outputPath;
};

// Two seconds of black at 30 fps, then two of white at 15: 90 frames, so
// 22.5 fps on average, and white from frame 45. Keeps the last second of
// black and the first of white, apart.
const exportVaried = async (name: string, mode: SequenceMode = ripple) => {
  const encoding = chooseEncoding("mov", source);
  const average = { numerator: 45, denominator: 2 };
  const timing = { rate: average, sampleRate: 48_000 };
  const filter = buildCutFilter([
    { start: 22, end: 44 },
    { start: 46, end: 68 },
  ], {
    ...timing,
    audioOffset: 0,
    isVariableFrameRate: true,
    hasVideo: true,
    mode,
    fades: false,
  });
  const outputPath = pathTo(`${mode}-${name}.mov`);
  const result = await runTool("ffmpeg", buildExportArgs({
    ...timing,
    sourcePath: pathTo(name),
    outputPath,
    encoding,
    keepsFrameTimes: mode === gaps,
    filterArgs: ["-filter_complex", filter],
    startTimecode: null,
  }), { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return outputPath;
};

// Each frame's average brightness, 0 (black) to 255 (white).
const readBrightness = async (path: string) => {
  const rawPath = `${path}.gray`;
  const result = await runTool("ffmpeg", [
    ...["-v", "error", "-i", path, "-vf", "scale=1:1:flags=area"],
    ...["-fps_mode", "passthrough", "-pix_fmt", "gray"],
    ...["-f", "rawvideo", "-y", rawPath],
  ], { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  return Array.from(await readFile(rawPath));
};

// The loudest float sample in a file, decoded as floats.
const floatPeak = async (path: string) => {
  const rawPath = `${path}.f32`;
  const result = await runTool("ffmpeg", [
    ...["-v", "error", "-i", path, "-map", "0:a", "-ac", "1"],
    ...["-f", "f32le", "-y", rawPath],
  ], { timeoutMs: 60_000 });
  if (!result.ok) throw new Error(result.stderr);
  const raw = await readFile(rawPath);
  const samples = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
};

const probe = async (path: string, entries: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-count_packets", "-show_entries", entries],
    ...["-of", "json", path],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  return JSON.parse(result.stdout).streams;
};

// When each frame is shown, in seconds.
const frameTimes = async (path: string) => {
  const result = await runTool("ffprobe", [
    ...["-v", "error", "-select_streams", "v:0"],
    ...["-show_entries", "packet=pts_time", "-of", "csv=p=0", path],
  ]);
  if (!result.ok) throw new Error(result.stderr);
  const times = result.stdout.trim().split("\n").map(Number);
  return times.sort((first, second) => first - second);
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
    // -y: a file read twice would otherwise wait at ffmpeg's prompt.
    ...["-f", "s16le", "-y", pcmPath],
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
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=320x180:rate=30000/1001"],
    ...["-f", "lavfi", "-i", "sine=frequency=440:sample_rate=44100"],
    ...["-frames:v", "200", "-shortest", "-c:v", "prores_ks"],
    ...["-c:a", "pcm_s16le", pathTo("take-44k.mov")],
  ], { timeoutMs: 60_000 });
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "color=black:size=320x180:rate=30:duration=2"],
    ...["-f", "lavfi", "-i", "color=white:size=320x180:rate=15:duration=2"],
    ...["-f", "lavfi", "-i", "sine=sample_rate=48000:duration=4"],
    ...["-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]"],
    ...["-map", "[v]", "-map", "2:a", "-fps_mode", "passthrough"],
    ...["-c:v", "prores_ks", "-c:a", "pcm_s16le"],
    pathTo("take-varied.mov"),
  ], { timeoutMs: 60_000 });
  // A second at 30 fps, then one at 24, whose frames fall between. As MP4
  // first: copied into MKV, it claims one rate for both.
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "testsrc=size=320x180:rate=30:duration=1"],
    ...["-f", "lavfi", "-i", "testsrc=size=320x180:rate=24:duration=1"],
    ...["-f", "lavfi", "-i", "sine=sample_rate=48000:duration=2"],
    ...["-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]"],
    ...["-map", "[v]", "-map", "2:a", "-fps_mode", "passthrough"],
    ...["-enc_time_base:v", "1:1000", "-c:v", "libx264"],
    ...["-c:a", "aac", pathTo("take-uneven.mp4")],
  ], { timeoutMs: 60_000 });
  await runTool("ffmpeg", [
    ...["-v", "error", "-i", pathTo("take-uneven.mp4"), "-c", "copy"],
    pathTo("take-uneven.mkv"),
  ]);
  // A float recorder's take: peaks at twice full scale, which only float
  // can hold (sine plays at 1/8 of full scale, so ×16).
  await runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi"],
    ...["-i", "sine=frequency=440:sample_rate=48000:duration=7"],
    ...["-af", "aformat=sample_fmts=flt,volume=16"],
    ...["-c:a", "pcm_f32le", pathTo("take-float.wav")],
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

  it("with fades keeps exactly the same frames and samples", async () => {
    const path = await exportAs("mov", ripple, true);
    expect(await countVideoFrames(path)).toBe(String(keptFrames));
    expect((await trackLengths(path)).slice(0, 2)).toEqual([
      ["video", 93_093],
      ["audio", keptSamples],
    ]);
    expect(await decodedSamples(path)).toBe(keptSamples);
  }, 60_000);

  // The join is at sample 48,048 (30 frames of 1,601.6): the blend covers
  // the frame before it and the frame after, and every other sample stays
  // exactly where the hard cut puts it.
  it("with fades changes only the four frames around a join", async () => {
    const hard = await exportAs("wav");
    const faded = await exportAs("wav", ripple, true);
    expect(await decodedSamples(hard)).toBe(keptSamples);
    expect(await decodedSamples(faded)).toBe(keptSamples);
    const hardPcm = await readFile(`${hard}.pcm`);
    const fadedPcm = await readFile(`${faded}.pcm`);
    const part = (pcm: Buffer, from: number, to?: number) => {
      return pcm.subarray(from * 2, to === undefined ? undefined : to * 2);
    };
    expect(part(fadedPcm, 0, 44_845)).toEqual(part(hardPcm, 0, 44_845));
    expect(part(fadedPcm, 51_252)).toEqual(part(hardPcm, 51_252));
    expect(part(fadedPcm, 44_845, 51_252))
      .not.toEqual(part(hardPcm, 44_845, 51_252));
    // Constant gain: the blend is never louder than the audio around it.
    expect(await peakIn(faded, 44_845, 51_252))
      .toBeLessThanOrEqual(await peakIn(faded, 0, 44_845));
  }, 60_000);

  it("with gaps and fades fades out of and into each gap", async () => {
    const original = pathTo("take.mov");
    const path = await exportAs("mov", gaps, true);
    expect(await countVideoFrames(path))
      .toBe(await countVideoFrames(original));
    expect(await decodedSamples(path)).toBe(await decodedSamples(original));
    expect(await peakIn(path, 0, 12_813)).toBe(0);
    expect(await peakIn(path, 12_813, 16_016)).toBeGreaterThan(0);
    expect(await peakIn(path, 64_064, 67_268)).toBeGreaterThan(0);
    expect(await peakIn(path, 67_268, 156_957)).toBe(0);
    expect(await peakIn(path, 156_957, 160_160)).toBeGreaterThan(0);
    expect(await peakIn(path, 264_264, 300_000)).toBe(0);
  }, 60_000);

  it("keeps a variable-rate picture with its sound", async () => {
    const original = await readBrightness(pathTo("take-varied.mov"));
    expect(original).toHaveLength(90);
    const path = await exportVaried("take-varied.mov");
    const brightness = await readBrightness(path);
    expect(brightness).toHaveLength(44);
    expect(Math.max(...brightness.slice(0, 22))).toBeLessThan(20);
    expect(Math.min(...brightness.slice(22))).toBeGreaterThan(235);
    // Samples 46,934–93,867 and 98,134–145,067.
    expect(await decodedSamples(path)).toBe(93_866);
  }, 60_000);

  it("with gaps shows every frame when the original does", async () => {
    const path = await exportVaried("take-uneven.mkv", gaps);
    const times = await frameTimes(path);
    const originals = await frameTimes(pathTo("take-uneven.mkv"));
    const start = originals[0] ?? 0;
    expect(times).toHaveLength(54);
    const drifts = times.map((time, frame) => {
      return Math.abs(time - (originals[frame] ?? 0) + start);
    });
    expect(Math.max(...drifts)).toBeLessThan(0.001);
  }, 60_000);

  // Every format keeps the source's own rate: none resamples to 48 kHz.
  it("keeps a 44.1 kHz source's sample rate in every format", async () => {
    const formats: readonly MediaFormat[] = ["mp4", "mov", "wav", "mp3", "ogg"];
    const rates = await Promise.all(formats.map(async (format) => {
      const path = await exportAt44k(format);
      const streams = await probe(path, "stream=codec_type,sample_rate");
      return streams.find((stream: { codec_type: string }) => {
        return stream.codec_type === "audio";
      })?.sample_rate;
    }));
    expect(rates).toEqual(formats.map(() => "44100"));
  }, 60_000);

  // 24-bit integer would clip the take at full scale (#140).
  it("keeps a float take's format and peaks above full scale", async () => {
    const formats: readonly MediaFormat[] = ["wav", "mov"];
    const results = await Promise.all(formats.map(async (format) => {
      const path = await exportFloat(format);
      const [audio] = await probe(path, "stream=codec_name");
      const samples = await decodedSamples(path);
      return [audio.codec_name, samples, await floatPeak(path)];
    }));
    results.forEach(([codec, samples, peak]) => {
      expect(codec).toBe("pcm_f32le");
      expect(samples).toBe(keptSamples);
      expect(peak).toBeGreaterThan(1.9);
    });
  }, 60_000);
});
