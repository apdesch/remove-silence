import { describe, expect, it } from "vitest";

import readAudioOffset from "@/lib/media/probe/readAudioOffset";

const lengths = { sampleRate: 48_000, durationSeconds: 6 };

const offsetOf = (videoStart: number | null, audioStart: number | null) => {
  const timing = {
    frameCount: 180,
    frameTimes: [],
    videoStart,
    audioStart,
    endSeconds: null,
  };
  return readAudioOffset(timing, lengths);
};

describe("readAudioOffset", () => {
  it("counts whole samples from the first frame to the first sound", () => {
    expect(offsetOf(0, 0.5)).toBe(24_000);
    expect(offsetOf(0.016765, 0)).toBe(-805);
    expect(offsetOf(1.4, 1.4)).toBe(0);
  });

  it("gives 0 when a start isn't known", () => {
    expect(offsetOf(null, 0.5)).toBe(0);
    expect(offsetOf(0.5, null)).toBe(0);
  });

  it("ignores a start past the video's end", () => {
    expect(offsetOf(0, 6)).toBe(0);
    expect(offsetOf(95_443.7, 0)).toBe(0);
  });
});
