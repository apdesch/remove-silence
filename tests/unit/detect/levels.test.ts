import { describe, expect, it } from "vitest";
import { SILENCE_FLOOR_DB, computeWindowLevels } from "@/lib/detect/levels";

const SAMPLE_RATE = 16_000;
const WINDOW_SIZE = 160;

const squareWave = (length: number, amplitude: number) =>
  Float32Array.from({ length }, (_, index) => (index % 2 === 0 ? amplitude : -amplitude));

describe("computeWindowLevels", () => {
  it("measures full scale as 0 dBFS", () => {
    const levels = computeWindowLevels(squareWave(WINDOW_SIZE * 3, 1), SAMPLE_RATE);
    expect(Array.from(levels)).toEqual([0, 0, 0]);
  });

  it("measures half scale as about -6 dBFS", () => {
    const [level] = computeWindowLevels(squareWave(WINDOW_SIZE, 0.5), SAMPLE_RATE);
    expect(level).toBeCloseTo(-6.02, 2);
  });

  it("clamps digital silence to the floor", () => {
    const levels = computeWindowLevels(new Float32Array(WINDOW_SIZE * 2), SAMPLE_RATE);
    expect(Array.from(levels)).toEqual([SILENCE_FLOOR_DB, SILENCE_FLOOR_DB]);
  });

  it("keeps a separate level per window", () => {
    const samples = Float32Array.from([...squareWave(WINDOW_SIZE, 1), ...new Float32Array(WINDOW_SIZE)]);
    expect(Array.from(computeWindowLevels(samples, SAMPLE_RATE))).toEqual([0, SILENCE_FLOOR_DB]);
  });

  it("measures a trailing partial window on its own samples", () => {
    const samples = Float32Array.from([...squareWave(WINDOW_SIZE, 0.1), ...squareWave(10, 1)]);
    const levels = computeWindowLevels(samples, SAMPLE_RATE);
    expect(levels).toHaveLength(2);
    expect(levels[1]).toBe(0);
  });

  it("returns no levels for empty audio or an invalid sample rate", () => {
    expect(computeWindowLevels(new Float32Array(0), SAMPLE_RATE)).toHaveLength(0);
    expect(computeWindowLevels(squareWave(100, 1), 0)).toHaveLength(0);
    expect(computeWindowLevels(squareWave(100, 1), Number.NaN)).toHaveLength(0);
  });
});
