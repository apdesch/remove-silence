import { describe, expect, it } from "vitest";

import createLevelBuilder from "@/lib/detect/createLevelBuilder";

const samples = Float32Array.from({ length: 1001 }, (_, index) => {
  return Math.sin(index / 7) * (index % 300) / 300;
});

const levelsIn = (chunk: number) => {
  const builder = createLevelBuilder(16_000);
  for (let start = 0; start < samples.length; start += chunk) {
    const piece = samples.subarray(start, start + chunk);
    builder.push(piece);
  }

  return builder.finish();
};

describe("createLevelBuilder", () => {
  it("gives the same levels however the samples are split", () => {
    const whole = levelsIn(samples.length);
    expect(whole).toHaveLength(7);
    const splits = [1, 7, 159, 161].map(levelsIn);
    for (const levels of splits) expect(levels).toEqual(whole);
  });

  it("measures the last, shorter window over its own samples", () => {
    const builder = createLevelBuilder(16_000);
    builder.push(new Float32Array(160).fill(0.5));
    builder.push(new Float32Array(10).fill(0.1));
    const [, last] = builder.finish();
    expect(last).toBeCloseTo(-20, 5);
  });
});
