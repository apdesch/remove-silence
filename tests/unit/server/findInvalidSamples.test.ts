import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import findInvalidSamples from "@/lib/server/findInvalidSamples";
import runTool from "@/lib/server/runTool";

const directory = join(tmpdir(), `remove-silence-samples-${process.pid}`);

const pathTo = (name: string) => join(directory, `${name}.wav`);

// One second of float audio whose sample 24,000 is this expression.
const makeFloats = (name: string, sample: string) => {
  return runTool("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i"],
    `aevalsrc='if(eq(n,24000),${sample},0.4*sin(n/30))':s=48000:d=1`,
    ...["-c:a", "pcm_f32le", pathTo(name)],
  ]);
};

beforeAll(async () => {
  await mkdir(directory, { recursive: true });
  await makeFloats("clean", "0");
  await makeFloats("nan", "0/0");
  await makeFloats("infinite", "1/0");
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("findInvalidSamples", () => {
  it("finds a single NaN or infinite sample", async () => {
    expect(await findInvalidSamples(pathTo("nan"))).toBe(true);
    expect(await findInvalidSamples(pathTo("infinite"))).toBe(true);
  });

  it("finds none in clean audio", async () => {
    expect(await findInvalidSamples(pathTo("clean"))).toBe(false);
  });

  it("assumes there are some when it can't read the file", async () => {
    expect(await findInvalidSamples(pathTo("missing"))).toBe(true);
  });
});
