import { describe, expect, it } from "vitest";

import type { Sequence } from "@/lib/timeline/buildSequence";

import visibleSampleRange from "@/lib/waveform/visibleSampleRange";

const whole = (totalFrames: number): Sequence => ({
  mode: "gaps",
  clips: [{ sourceStart: 0, sourceEnd: totalFrames, sequenceStart: 0 }],
  totalFrames,
  isCut: false,
});

// 25 fps: 1,920 samples a frame.
const perFrame = 1920;

describe("visibleSampleRange", () => {
  it("covers the frames in view, the last one whole", () => {
    const range = visibleSampleRange(whole(1000), {
      firstFrame: 100,
      lastFrame: 150,
    }, perFrame);
    expect(range).toEqual({ start: 192_000, end: 289_920 });
  });

  it("spans every visible clip's file frames", () => {
    const sequence = {
      ...whole(300),
      clips: [
        { sourceStart: 0, sourceEnd: 100, sequenceStart: 0 },
        { sourceStart: 200, sourceEnd: 400, sequenceStart: 100 },
      ],
    };
    const view = { firstFrame: 50, lastFrame: 120 };
    expect(visibleSampleRange(sequence, view, perFrame)).toEqual({
      start: 96_000,
      end: 424_320,
    });
  });

  it("is null past 30 s of audio, where the peak levels suffice", () => {
    const view = { firstFrame: 0, lastFrame: 800 };
    expect(visibleSampleRange(whole(1000), view, perFrame)).toBeNull();
  });

  it("is null when nothing is in view", () => {
    const view = { firstFrame: 2000, lastFrame: 2100 };
    expect(visibleSampleRange(whole(1000), view, perFrame)).toBeNull();
  });
});
