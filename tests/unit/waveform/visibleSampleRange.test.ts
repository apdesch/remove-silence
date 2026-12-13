import { describe, expect, it } from "vitest";

import type { Sequence } from "@/lib/timeline/buildSequence";

import visibleSampleRange from "@/lib/waveform/visibleSampleRange";

const whole = (totalFrames: number): Sequence => ({
  clips: [{ sourceStart: 0, sourceEnd: totalFrames, sequenceStart: 0 }],
  totalFrames,
});

// 25 fps: 1,920 samples a frame.
const perFrame = 1920;

describe("visibleSampleRange", () => {
  it("covers the frames in view and a frame before, the last one whole", () => {
    const range = visibleSampleRange(whole(1000), {
      firstFrame: 100,
      lastFrame: 150,
    }, perFrame);
    expect(range).toEqual({ start: 190_080, end: 289_920 });
  });

  // The first column can start before the first visible frame: a view
  // starting at 50.0446 frames put it 68 samples before the old range.
  it("covers a column that starts just before the first frame", () => {
    const range = visibleSampleRange(whole(1000), {
      firstFrame: 50.0446,
      lastFrame: 70,
    }, perFrame);
    const columnStart = Math.floor(50.0446 * perFrame) - 68;
    expect(range?.start).toBeLessThanOrEqual(columnStart);
  });

  it("never starts before the file", () => {
    const range = visibleSampleRange(whole(1000), {
      firstFrame: 0.5,
      lastFrame: 20,
    }, perFrame);
    expect(range?.start).toBe(0);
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
      start: 94_080,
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
