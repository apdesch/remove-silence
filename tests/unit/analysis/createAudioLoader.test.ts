import { describe, expect, it } from "vitest";

import createAudioLoader from "@/lib/analysis/createAudioLoader";
import splitStereo from "@/lib/analysis/splitStereo";
import computeWindowLevels from "@/lib/detect/computeWindowLevels";
import filterBelowSpeech from "@/lib/detect/filterBelowSpeech";
import buildPeakPyramid from "@/lib/waveform/buildPeakPyramid";

const sampleRate = 16_000;

// Speech-like: a tone that swells and stops, with a little hum, so the
// filter, the windows and the peaks all have something to get wrong.
const makeAudio = (frames: number, channels: number) => {
  return Float32Array.from({ length: frames * channels }, (_, index) => {
    const time = Math.floor(index / channels) / sampleRate;
    const swell = Math.sin(Math.PI * time) ** 2;
    const voice = time % 1 < 0.6 ? 0.5 * swell * Math.sin(2400 * time) : 0;
    const side = index % channels === 0 ? 1 : 0.7;
    return side * voice + 0.01 * Math.sin(2 * Math.PI * 50 * time);
  });
};

const stream = (samples: Float32Array, channels: number, chunk: number) => {
  const loader = createAudioLoader(sampleRate, channels);
  const bytes = new Uint8Array(samples.buffer);
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    const piece = bytes.slice(offset, offset + chunk);
    loader.push(piece);
  }

  return loader.finish();
};

// What the worker built from the whole buffer before it streamed.
const wholeBuffer = (samples: Float32Array, channels: number) => {
  if (channels !== 2) {
    const peaks = buildPeakPyramid(samples);
    const heard = filterBelowSpeech(samples, sampleRate);
    const levels = computeWindowLevels(heard, sampleRate);
    return { peaks, lanes: [peaks], levels };
  }
  const { left, right, mix } = splitStereo(samples);
  const heard = filterBelowSpeech(mix, sampleRate);
  return {
    peaks: buildPeakPyramid(mix),
    lanes: [buildPeakPyramid(left), buildPeakPyramid(right)],
    levels: computeWindowLevels(heard, sampleRate),
  };
};

// Byte counts that split samples, stereo pairs, windows and peak buckets.
const chunkSizes = [1, 3, 6, 642, 4093, 65_536, 1_000_000];

describe("createAudioLoader", () => {
  for (const channels of [1, 2]) {
    it(`matches the whole buffer exactly, ${channels} channel(s)`, () => {
      const samples = makeAudio(sampleRate * 3 + 37, channels);
      const expected = wholeBuffer(samples, channels);
      for (const chunk of chunkSizes) {
        const loaded = stream(samples, channels, chunk);
        expect(loaded.levels).toEqual(expected.levels);
        expect(loaded.peaks).toEqual(expected.peaks);
        expect(loaded.lanePeaks).toEqual(expected.lanes);
        expect(loaded.durationSeconds).toBe((sampleRate * 3 + 37) / sampleRate);
      }
    });
  }

  it("gives stereo a lane per side, and mono one lane", () => {
    const stereo = stream(makeAudio(sampleRate, 2), 2, 4096);
    expect(stereo.lanePeaks).toHaveLength(2);
    expect(stereo.durationSeconds).toBe(1);
    const mono = stream(makeAudio(sampleRate, 1), 1, 4096);
    expect(mono.lanePeaks).toEqual([mono.peaks]);
  });

  it("drops a partial sample left at the end", () => {
    const loader = createAudioLoader(sampleRate, 1);
    loader.push(new Uint8Array(4 * 160 + 2));
    const { levels, durationSeconds } = loader.finish();
    expect(levels).toEqual(Float32Array.from([-120]));
    expect(durationSeconds).toBe(160 / sampleRate);
  });
});
