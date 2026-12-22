import { describe, expect, it } from "vitest";

import createSpeechFilter from "@/lib/detect/createSpeechFilter";

const samples = Float32Array.from({ length: 2000 }, (_, index) => {
  return Math.sin(index / 3) + 0.5 * Math.sin(index / 300);
});

describe("createSpeechFilter", () => {
  it("carries its memory from one chunk to the next", () => {
    const whole = createSpeechFilter(16_000)(samples);
    const filter = createSpeechFilter(16_000);
    const pieces = [samples.subarray(0, 1), samples.subarray(1, 777),
      samples.subarray(777)].map(filter);
    const joined = new Float32Array(samples.length);
    let offset = 0;
    for (const piece of pieces) {
      joined.set(piece, offset);
      offset += piece.length;
    }
    expect(joined).toEqual(whole);
  });

  it("hears an invalid sample as silence, and the rest as before", () => {
    const silenced = samples.with(500, 0);
    const expected = createSpeechFilter(16_000)(silenced);
    for (const invalid of [Number.NaN, Infinity, -Infinity]) {
      const broken = samples.with(500, invalid);
      expect(createSpeechFilter(16_000)(broken)).toEqual(expected);
    }
  });

  it("passes audio through when the rate is too low to filter", () => {
    expect(createSpeechFilter(100)(samples)).toBe(samples);
  });
});
