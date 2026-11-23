import { describe, expect, it } from "vitest";
import silenceFloorDb from "@/lib/detect/silenceFloorDb";
import computeWindowLevels from "@/lib/detect/computeWindowLevels";

const sampleRate = 16_000;
const windowSize = 160;
const floor = silenceFloorDb;

const squareWave = (length: number, amplitude: number) => {
  return Float32Array.from({ length }, (_, index) => {
    return index % 2 === 0 ? amplitude : -amplitude;
  });
};

const levelsOf = (samples: Float32Array) => {
  return Array.from(computeWindowLevels(samples, sampleRate));
};

const join = (...parts: Float32Array[]) => {
  return Float32Array.from(parts.flatMap((part) => Array.from(part)));
};

describe("computeWindowLevels", () => {
  it("measures full scale as 0 dBFS", () => {
    expect(levelsOf(squareWave(windowSize * 3, 1))).toEqual([0, 0, 0]);
  });

  it("measures half scale as about -6 dBFS", () => {
    const [level] = levelsOf(squareWave(windowSize, 0.5));
    expect(level).toBeCloseTo(-6.02, 2);
  });

  it("clamps digital silence to the floor", () => {
    const silence = new Float32Array(windowSize * 2);
    expect(levelsOf(silence)).toEqual([floor, floor]);
  });

  it("keeps a separate level per window", () => {
    const silence = new Float32Array(windowSize);
    const samples = join(squareWave(windowSize, 1), silence);
    expect(levelsOf(samples)).toEqual([0, floor]);
  });

  it("measures a trailing partial window on its own samples", () => {
    const samples = join(squareWave(windowSize, 0.1), squareWave(10, 1));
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
