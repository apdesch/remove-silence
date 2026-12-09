import { describe, expect, it } from "vitest";

import filterBelowSpeech from "@/lib/detect/filterBelowSpeech";

const sampleRate = 16_000;

const sine = (frequency: number) => {
  return Float32Array.from({ length: sampleRate * 2 }, (_, index) => {
    return 0.5 * Math.sin((2 * Math.PI * frequency * index) / sampleRate);
  });
};

// The level of the second second, once the filter has settled.
const settledDecibels = (samples: Float32Array) => {
  const settled = samples.subarray(sampleRate);
  const power = settled.reduce((sum, sample) => sum + sample * sample, 0);
  return 10 * Math.log10(power / settled.length);
};

describe("filterBelowSpeech", () => {
  it("cuts a 10 Hz rumble by more than 30 dB", () => {
    const rumble = sine(10);
    const drop = settledDecibels(rumble) - settledDecibels(
      filterBelowSpeech(rumble, sampleRate),
    );
    expect(drop).toBeGreaterThan(30);
  });

  it("passes a 1 kHz tone within 0.1 dB", () => {
    const tone = sine(1000);
    const change = settledDecibels(tone) - settledDecibels(
      filterBelowSpeech(tone, sampleRate),
    );
    expect(Math.abs(change)).toBeLessThan(0.1);
  });

  it("keeps every sample in place", () => {
    const tone = sine(1000);
    expect(filterBelowSpeech(tone, sampleRate)).toHaveLength(tone.length);
  });

  it("leaves audio alone at a sample rate too low to filter", () => {
    const tone = sine(10);
    expect(filterBelowSpeech(tone, 100)).toBe(tone);
  });
});
