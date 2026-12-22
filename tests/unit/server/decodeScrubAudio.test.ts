import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import decodeScrubAudio from "@/lib/server/decodeScrubAudio";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-scrub-${process.pid}`);

const pathTo = (name: string) => join(directory, name);

const generate = (source: string, name: string) => {
  return runTool("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    source,
    pathTo(name),
  ]);
};

type DecodeOptions = Readonly<{ signal?: AbortSignal; audioOffset?: number }>;

const decode = (
  name: string,
  output: string,
  { signal, audioOffset = 0 }: DecodeOptions = {},
) => {
  const progress: number[] = [];
  const isMade = decodeScrubAudio({
    sourcePath: pathTo(name),
    outputPath: output,
    durationSeconds: 1,
    audio: { offsetSamples: audioOffset, hasInvalidSamples: false },
    signal: signal ?? new AbortController().signal,
    onProgress: (fraction) => progress.push(fraction),
  });
  return isMade.then((made) => ({ isMade: made, progress }));
};

const loudestLeftSample = (bytes: Buffer) => {
  let loudest = 0;
  for (let sample = 1; sample < bytes.length / 4; sample += 1) {
    const level = Math.abs(bytes.readInt16LE(sample * 4));
    if (level > Math.abs(bytes.readInt16LE(loudest * 4))) loudest = sample;
  }
  return loudest;
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  // One loud sample at 0.1 s (sample 4,410 of 44,100) in one second.
  await generate("aevalsrc='if(eq(n,4410),0.9,0)':s=44100:d=1", "click.wav");
  await generate("sine=frequency=440:sample_rate=44100:duration=1", "tone.mp3");
  await writeFile(pathTo("notes.txt"), "not media");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("decodeScrubAudio", () => {
  it("writes exactly 48,000 stereo samples per second, no header", async () => {
    const output = pathTo("click.pcm");
    expect((await decode("click.wav", output)).isMade).toBe(true);
    const bytes = await readFile(output);
    expect(bytes.length).toBe(48_000 * 4);
    expect(loudestLeftSample(bytes)).toBe(4800);
    expect(bytes.readInt16LE(4800 * 4 + 2)).toBe(bytes.readInt16LE(4800 * 4));
  });

  it("lines the sound up with the first frame", async () => {
    // The click is sample 4,410 of 44,100: 2,205 later, then 2,205 sooner.
    const late = pathTo("late.pcm");
    await decode("click.wav", late, { audioOffset: 2205 });
    expect(loudestLeftSample(await readFile(late))).toBe(7200);
    const early = pathTo("early.pcm");
    await decode("click.wav", early, { audioOffset: -2205 });
    expect(loudestLeftSample(await readFile(early))).toBe(2400);
  });

  it("leaves out the MP3 encoder's padding", async () => {
    const output = pathTo("tone.pcm");
    expect((await decode("tone.mp3", output)).isMade).toBe(true);
    expect((await readFile(output)).length).toBe(48_000 * 4);
  });

  it("fails cleanly for a file that isn't media", async () => {
    const output = pathTo("notes.pcm");
    expect((await decode("notes.txt", output)).isMade).toBe(false);
    const left = await readdir(directory);
    expect(left.filter((name) => name.startsWith("notes.pcm"))).toEqual([]);
  });

  it("reports its progress up to the end", async () => {
    const { progress } = await decode("click.wav", pathTo("progress.pcm"));
    expect(progress.at(-1)).toBeCloseTo(1, 2);
    expect(Math.max(...progress)).toBeLessThanOrEqual(1);
  });

  it("leaves nothing behind when it's canceled", async () => {
    const output = pathTo("canceled.pcm");
    const { isMade } = await decode("click.wav", output, {
      signal: AbortSignal.abort(),
    });
    expect(isMade).toBe(false);
    const left = await readdir(directory);
    expect(left.filter((name) => name.startsWith("canceled"))).toEqual([]);
  });
});
