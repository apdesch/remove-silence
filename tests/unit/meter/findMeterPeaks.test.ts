import { describe, expect, it } from "vitest";

import findMeterPeaks from "@/lib/meter/findMeterPeaks";

// 8 s of picture at 8 frames a second, its sound in 5 ms peaks.
const file = { frameSeconds: 0.125, durationSeconds: 8, peaksPerSecond: 200 };

describe("findMeterPeaks", () => {
  it("reads the frame under a still playhead", () => {
    const read = { ...file, previousSeconds: null, seconds: 1.5 };
    expect(findMeterPeaks(read)).toEqual({
      from: 287,
      to: 313,
      isSeek: false,
    });
  });

  it("reads everything played since the last frame", () => {
    const read = { ...file, previousSeconds: 1.5, seconds: 1.625 };
    expect(findMeterPeaks(read)).toEqual({
      from: 300,
      to: 325,
      isSeek: false,
    });
  });

  it("reads the same audio played backward", () => {
    const read = { ...file, previousSeconds: 1.625, seconds: 1.5 };
    expect(findMeterPeaks(read)).toEqual({
      from: 300,
      to: 325,
      isSeek: false,
    });
  });

  it("reads only the new frame after a seek", () => {
    const read = { ...file, previousSeconds: 0, seconds: 1.5 };
    expect(findMeterPeaks(read)).toEqual({ from: 287, to: 313, isSeek: true });
  });

  it("stays inside the file at its last frame", () => {
    const read = { ...file, previousSeconds: null, seconds: 8 };
    expect(findMeterPeaks(read)).toEqual({
      from: 1587,
      to: 1600,
      isSeek: false,
    });
  });

  it("reads nothing from a file with no length", () => {
    const read = { ...file, durationSeconds: 0, previousSeconds: null };
    expect(findMeterPeaks({ ...read, seconds: 0 })).toEqual({
      from: 0,
      to: 0,
      isSeek: false,
    });
  });
});
