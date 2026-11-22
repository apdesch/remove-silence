import { expect, test } from "@playwright/test";
import toFrameRegions from "@/lib/detect/frameRegions";
import { computeWindowLevels } from "@/lib/detect/levels";
import findSilentRuns from "@/lib/detect/silentRuns";
import { SEGMENTS, silenceRanges } from "../../scripts/makeFixtures";
import { fetchPcm, uploadFixture } from "./fixtures";

type Range = { start: number; end: number };

const SAMPLE_RATE = 16_000;
const MINIMUM_SECONDS = 0.48;
const fps25 = {
  numerator: 25,
  denominator: 1
};

const detectRegions = (
  samples: Float32Array,
  durationSeconds: number,
  thresholdDb: number
) => {
  const levels = computeWindowLevels(samples, SAMPLE_RATE);
  const runs = findSilentRuns(levels, {
    thresholdDb,
    minimumSeconds: MINIMUM_SECONDS
  });
  return toFrameRegions(runs, {
    preHeadFrames: 0,
    postTailFrames: 0,
    rate: fps25,
    totalFrames: Math.floor(durationSeconds * 25)
  });
};

const expectedRegions = (durationSeconds: number) => {
  const silences = silenceRanges(SEGMENTS).filter(({ start, end }) => {
    return end - start >= MINIMUM_SECONDS;
  });
  return toFrameRegions(silences, {
    preHeadFrames: 0,
    postTailFrames: 0,
    rate: fps25,
    totalFrames: Math.floor(durationSeconds * 25)
  });
};

const expectNear = (actual = -1, expected: number, tolerance: number) => {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

const expectClose = (
  actual: readonly Range[],
  expected: readonly Range[],
  toleranceFrames: number
) => {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((range, index) => {
    expectNear(actual[index]?.start, range.start, toleranceFrames);
    expectNear(actual[index]?.end, range.end, toleranceFrames);
  });
};

const analyse = async (
  request: Parameters<typeof fetchPcm>[0],
  fixture: string,
  thresholdDb: number
) => {
  const media = await uploadFixture(request, fixture);
  const samples = await fetchPcm(request, media.id);
  const duration = media.info.durationSeconds;
  return {
    actual: detectRegions(samples, duration, thresholdDb),
    expected: expectedRegions(duration)
  };
};

test.describe("silence detection on fixtures with known silences", () => {
  test("finds the silences in clean audio", async ({ request }) => {
    const fixture = "tone-silence.wav";
    const { actual, expected } = await analyse(request, fixture, -40);
    expect(expected).toEqual([
      {
        start: 50,
        end: 87
      },
      {
        start: 223,
        end: 272
      }
    ]);
    expectClose(actual, expected, 1);
  });

  test("ignores a noise floor below the threshold", async ({ request }) => {
    const fixture = "tone-silence-noisy.wav";
    const { actual, expected } = await analyse(request, fixture, -40);
    expectClose(actual, expected, 1);
  });

  test("treats the noise floor as sound below it", async ({ request }) => {
    const fixture = "tone-silence-noisy.wav";
    const { actual } = await analyse(request, fixture, -60);
    expect(actual).toEqual([]);
  });

  test("finds the silences in a video file", async ({ request }) => {
    const fixture = "tone-silence.mp4";
    const { actual, expected } = await analyse(request, fixture, -40);
    expectClose(actual, expected, 2);
  });
});
