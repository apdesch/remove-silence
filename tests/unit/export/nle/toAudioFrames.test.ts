import { describe, expect, it } from "vitest";

import editorFrameRates from "@/lib/export/nle/editorFrameRates";
import toAudioFrames from "@/lib/export/nle/toAudioFrames";
import buildSequence from "@/lib/timeline/buildSequence";

// Hundredths of a second: 0–1.5 s and 3–5 s of a 10 s file.
const kept = [{ start: 0, end: 150 }, { start: 300, end: 500 }];

const target = {
  editorRate: editorFrameRates.fallback,
  timeReference: null,
  sampleRate: 48_000,
};

const ripple = buildSequence(kept, 1000, "ripple");

describe("toAudioFrames", () => {
  it("defaults to a 29.97 timeline from zero", () => {
    expect(toAudioFrames(ripple, 1000, target)).toMatchObject({
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: false,
      startFrame: 0,
      // 10 s is 299.7 frames, rounded up.
      sourceFrames: 300,
    });
  });

  it("rounds each clip outward to whole frames, back to back", () => {
    const placed = toAudioFrames(ripple, 1000, target);
    // 1.5 s is 44.96 frames → 45; 3 s is 89.91 → 89; 5 s is 149.85 → 150.
    expect(placed.clips).toEqual([
      { sourceIn: 0, sourceOut: 45, recordIn: 0 },
      { sourceIn: 89, sourceOut: 150, recordIn: 45 },
    ]);
    expect(placed.recordFrames).toBe(106);
  });

  it("keeps each clip at its source place with gaps", () => {
    const gaps = buildSequence(kept, 1000, "gaps");
    const placed = toAudioFrames(gaps, 1000, target);
    expect(placed.clips.map((clip) => clip.recordIn)).toEqual([0, 89]);
    expect(placed.recordFrames).toBe(300);
  });

  it("merges clips that touch once rounded", () => {
    const close = [{ start: 0, end: 150 }, { start: 151, end: 200 }];
    const sequence = buildSequence(close, 1000, "ripple");
    expect(toAudioFrames(sequence, 1000, target).clips)
      .toEqual([{ sourceIn: 0, sourceOut: 60, recordIn: 0 }]);
  });

  it("uses the chosen rate", () => {
    const pal = editorFrameRates.options.find((option) => option.id === "25");
    if (!pal) throw new Error("25 fps is missing");
    const placed = toAudioFrames(ripple, 1000, { ...target, editorRate: pal });
    expect(placed).toMatchObject({ isDropFrame: false, sourceFrames: 250 });
    expect(placed.clips[1]).toEqual({
      sourceIn: 75,
      sourceOut: 125,
      // The first clip, 0–1.5 s, ends on frame 37.5, rounded up to 38.
      recordIn: 38,
    });
  });

  it("starts at a Broadcast Wave time reference", () => {
    // 172,800,000 samples at 48 kHz is one hour: 107,892.1 frames at
    // 29.97, on the nearest frame.
    const placed = toAudioFrames(ripple, 1000, {
      ...target,
      timeReference: 172_800_000,
    });
    expect(placed.startFrame).toBe(107_892);
  });
});
