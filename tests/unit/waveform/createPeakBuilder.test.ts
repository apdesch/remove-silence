import { describe, expect, it } from "vitest";

import createPeakBuilder from "@/lib/waveform/createPeakBuilder";

const samples = Float32Array.from({ length: 1234 }, (_, index) => {
  return Math.sin(index / 5) * (index % 97) / 97;
});

const peaksIn = (chunk: number) => {
  const builder = createPeakBuilder();
  for (let start = 0; start < samples.length; start += chunk) {
    const piece = samples.subarray(start, start + chunk);
    builder.push(piece);
  }

  return builder.finish();
};

describe("createPeakBuilder", () => {
  it("gives the same peaks however the samples are split", () => {
    const whole = peaksIn(samples.length);
    expect(whole[0]?.minimums).toHaveLength(16);
    for (const chunk of [1, 3, 79, 81]) expect(peaksIn(chunk)).toEqual(whole);
  });

  it("halves each level until one peak is left", () => {
    const levels = peaksIn(samples.length);
    expect(levels.map((level) => level.samplesPerPeak))
      .toEqual([80, 160, 320, 640, 1280]);
    expect(levels.at(-1)?.minimums).toHaveLength(1);
  });
});
