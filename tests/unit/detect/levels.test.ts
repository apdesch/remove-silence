import { describe, expect, it } from "vitest";
import { SILENCE_FLOOR_DB, computeWindowLevels } from "@/lib/detect/levels";

const SAMPLE_RATE = 16_000;
const WINDOW_SIZE = 160;
const FLOOR = SILENCE_FLOOR_DB;

const squareWave = (length: number, amplitude: number) => {
  return Float32Array.from({ length }, (_, index) => {
    return index % 2 === 0 ? amplitude : -amplitude;
  });
};

const levelsOf = (samples: Float32Array) => {
  return Array.from(computeWindowLevels(samples, SAMPLE_RATE));
};

const join = (...parts: Float32Array[]) => {
  return Float32Array.from(parts.flatMap((part) => Array.from(part)));
};

describe("computeWindowLevels", () => {
  it("measures full scale as 0 dBFS", () => {
    expect(levelsOf(squareWave(WINDOW_SIZE * 3, 1))).toEqual([0, 0, 0]);
  });

  it("measures half scale as about -6 dBFS", () => {
    const [level] = levelsOf(squareWave(WINDOW_SIZE, 0.5));
    expect(level).toBeCloseTo(-6.02, 2);
  });

  it("clamps digital silence to the floor", () => {
    const silence = new Float32Array(WINDOW_SIZE * 2);
    expect(levelsOf(silence)).toEqual([FLOOR, FLOOR]);
  });

  it("keeps a separate level per window", () => {
    const silence = new Float32Array(WINDOW_SIZE);
    const samples = join(squareWave(WINDOW_SIZE, 1), silence);
    expect(levelsOf(samples)).toEqual([0, FLOOR]);
  });

  it("measures a trailing partial window on its own samples", () => {
    const samples = join(squareWave(WINDOW_SIZE, 0.1), squareWave(10, 1));
    const levels = levelsOf(samples);
    expect(levels).toHaveLength(2);
    expect(levels[1]).toBe(0);
  });

  it("returns no levels for empty audio or an invalid sample rate", () => {
    const wave = squareWave(100, 1);
    expect(levelsOf(new Float32Array(0))).toHaveLength(0);
    expect(computeWindowLevels(wave, 0)).toHaveLength(0);
    expect(computeWindowLevels(wave, Number.NaN)).toHaveLength(0);
  });
});
